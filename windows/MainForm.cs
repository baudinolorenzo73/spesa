using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;

namespace ListaSpesa.Windows;

internal sealed class MainForm : Form
{
    private const string AppHost = "appassets.local";
    private readonly WebView2 webView = new() { Dock = DockStyle.Fill };

    public MainForm()
    {
        Text = "Lista della Spesa";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(420, 640);
        ClientSize = new Size(1180, 800);
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Controls.Add(webView);
        Shown += async (_, _) => await InitializeWebViewAsync();
    }

    private async System.Threading.Tasks.Task InitializeWebViewAsync()
    {
        try
        {
            string webRoot = Path.Combine(AppContext.BaseDirectory, "www");
            string indexPath = Path.Combine(webRoot, "index.html");
            if (!File.Exists(indexPath))
                throw new FileNotFoundException("Manca www\\index.html accanto al programma.", indexPath);

            string dataDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Lollo", "ListaSpesa", "WebView2");
            Directory.CreateDirectory(dataDir);

            CoreWebView2Environment environment = await CoreWebView2Environment.CreateAsync(
                browserExecutableFolder: null,
                userDataFolder: dataDir);
            await webView.EnsureCoreWebView2Async(environment);

            CoreWebView2 core = webView.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = true;
            core.Settings.IsStatusBarEnabled = false;
            core.SetVirtualHostNameToFolderMapping(
                AppHost,
                webRoot,
                CoreWebView2HostResourceAccessKind.DenyCors);

            core.NavigationStarting += (_, e) =>
            {
                if (Uri.TryCreate(e.Uri, UriKind.Absolute, out Uri? uri) &&
                    uri.Scheme != "about" &&
                    !string.Equals(uri.Host, AppHost, StringComparison.OrdinalIgnoreCase))
                {
                    e.Cancel = true;
                    OpenExternal(e.Uri);
                }
            };

            core.NewWindowRequested += (_, e) =>
            {
                e.Handled = true;
                OpenExternal(e.Uri);
            };

            core.DownloadStarting += (_, e) =>
            {
                string downloadDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                    "Downloads", "ListaSpesa");
                Directory.CreateDirectory(downloadDir);
                string fileName = Path.GetFileName(e.ResultFilePath);
                if (string.IsNullOrWhiteSpace(fileName)) fileName = "lista-spesa-download";
                e.ResultFilePath = Path.Combine(downloadDir, fileName);
                e.Handled = true;
            };

            webView.Source = new Uri($"https://{AppHost}/index.html");
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                "Avvio non riuscito. Verifica che Microsoft Edge WebView2 sia installato.\n\n" + ex.Message,
                "Lista della Spesa",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            Close();
        }
    }

    private static void OpenExternal(string uri)
    {
        if (!Uri.TryCreate(uri, UriKind.Absolute, out Uri? parsed) ||
            (parsed.Scheme != Uri.UriSchemeHttp && parsed.Scheme != Uri.UriSchemeHttps))
            return;

        try
        {
            Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true });
        }
        catch
        {
            // Il collegamento esterno resta ignorato se Windows non trova un browser.
        }
    }
}
