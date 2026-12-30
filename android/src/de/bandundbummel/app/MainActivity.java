package de.bandundbummel.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final String START_URL = "https://band-und-bummel.pages.dev/";
    private static final String HOST = "band-und-bummel.pages.dev";
    private static final String OFFLINE_URL = "file:///android_asset/offline.html";
    private static final int BRAND_BACKGROUND = Color.parseColor("#0b1119");
    private static final String LATEST_RELEASE_API =
        "https://api.github.com/repos/schwalberaser/band-und-bummel/releases/latest";
    private static final String RELEASES_URL =
        "https://github.com/schwalberaser/band-und-bummel/releases";
    private static final String DOWNLOAD_URL_PREFIX =
        "https://github.com/schwalberaser/band-und-bummel/releases/download/";
    private static final String UPDATE_PREFS = "bandundbummel_updates";
    private static final long UPDATE_CHECK_INTERVAL_MS = 6L * 60 * 60 * 1000;
    private static final long UPDATE_REMIND_INTERVAL_MS = 24L * 60 * 60 * 1000;

    private WebView webView;
    private ProgressBar progressBar;
    private boolean tvMode;

    private boolean isTelevisionDevice() {
        int uiMode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_TYPE_MASK;
        if (uiMode == Configuration.UI_MODE_TYPE_TELEVISION) return true;
        PackageManager pm = getPackageManager();
        return pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK)
            || pm.hasSystemFeature("android.hardware.type.television");
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        tvMode = isTelevisionDevice();
        Window window = getWindow();
        window.setStatusBarColor(BRAND_BACKGROUND);
        window.setNavigationBarColor(BRAND_BACKGROUND);
        if (tvMode) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BRAND_BACKGROUND);

        webView = new WebView(this);
        webView.setBackgroundColor(BRAND_BACKGROUND);
        root.addView(
            webView,
            new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setVisibility(View.VISIBLE);
        FrameLayout.LayoutParams progressParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            6
        );
        progressParams.gravity = Gravity.TOP;
        root.addView(progressBar, progressParams);

        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(
            settings.getUserAgentString()
                + (tvMode ? " BandUndBummelTV/1.0.4" : " BandUndBummelAndroid/1.0.4")
        );
        if (tvMode) {
            // Fernbedienung: WebView bekommt den Fokus und nimmt D-Pad-/OK-Tasten entgegen.
            webView.setFocusable(true);
            webView.setFocusableInTouchMode(true);
            webView.requestFocus();
        }

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, false);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
                progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
            }

            @Override
            public boolean onCreateWindow(
                WebView view,
                boolean isDialog,
                boolean isUserGesture,
                Message resultMsg
            ) {
                // Links mit target="_blank" (z. B. GitHub-Seite, Feedback-Hub, Vorschlag) im Systembrowser öffnen.
                WebView popup = new WebView(view.getContext());
                popup.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                        openExternal(request.getUrl());
                        v.post(new Runnable() {
                            @Override
                            public void run() {
                                v.destroy();
                            }
                        });
                        return true;
                    }

                    @SuppressWarnings("deprecation")
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, String url) {
                        openExternal(Uri.parse(url));
                        v.post(new Runnable() {
                            @Override
                            public void run() {
                                v.destroy();
                            }
                        });
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleNavigation(request.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNavigation(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progressBar.setVisibility(View.GONE);
                if (tvMode) {
                    injectTvNavigation(view);
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && !OFFLINE_URL.equals(request.getUrl().toString())) {
                    showOfflinePage(view);
                }
            }

            @SuppressWarnings("deprecation")
            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                if (Build.VERSION.SDK_INT < 23 && !OFFLINE_URL.equals(failingUrl)) {
                    showOfflinePage(view);
                }
            }

            @Override
            public void onReceivedHttpError(
                WebView view,
                WebResourceRequest request,
                WebResourceResponse errorResponse
            ) {
                if (
                    request.isForMainFrame()
                        && errorResponse.getStatusCode() >= 500
                        && !OFFLINE_URL.equals(request.getUrl().toString())
                ) {
                    showOfflinePage(view);
                }
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }

        checkForUpdates();
    }

    private String currentVersionName() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            return info.versionName == null ? "" : info.versionName;
        } catch (Exception ignored) {
            return "";
        }
    }

    // Liefert die ersten drei Zahlen einer Version, z. B. "v1.0.4" -> {1, 0, 4}.
    private static int[] parseVersion(String value) {
        if (value == null) return null;
        String cleaned = value.trim();
        if (cleaned.startsWith("v") || cleaned.startsWith("V")) {
            cleaned = cleaned.substring(1);
        }
        String[] parts = cleaned.split("[.\\-+]");
        if (parts.length < 3) return null;
        int[] numbers = new int[3];
        for (int i = 0; i < 3; i++) {
            if (!parts[i].matches("\\d{1,5}")) return null;
            numbers[i] = Integer.parseInt(parts[i]);
        }
        return numbers;
    }

    private static int compareVersions(int[] left, int[] right) {
        for (int i = 0; i < 3; i++) {
            if (left[i] != right[i]) {
                return left[i] < right[i] ? -1 : 1;
            }
        }
        return 0;
    }

    private static String readStream(InputStream input) throws Exception {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] chunk = new byte[4096];
        int read;
        int total = 0;
        while ((read = input.read(chunk)) != -1 && total < 256 * 1024) {
            buffer.write(chunk, 0, read);
            total += read;
        }
        input.close();
        return buffer.toString("UTF-8");
    }

    // Prüft höchstens alle 6 Stunden die neueste GitHub-Release auf eine neuere APK.
    private void checkForUpdates() {
        final String currentVersion = currentVersionName();
        final int[] currentParts = parseVersion(currentVersion);
        if (currentParts == null) return;

        final SharedPreferences prefs = getSharedPreferences(UPDATE_PREFS, MODE_PRIVATE);
        long now = System.currentTimeMillis();
        if (now - prefs.getLong("last_check", 0L) < UPDATE_CHECK_INTERVAL_MS) return;
        final String dismissedVersion = prefs.getString("dismissed_version", "");
        final long dismissedAt = prefs.getLong("dismissed_at", 0L);

        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection connection = null;
                try {
                    URL url = new URL(LATEST_RELEASE_API);
                    connection = (HttpURLConnection) url.openConnection();
                    connection.setConnectTimeout(10000);
                    connection.setReadTimeout(10000);
                    connection.setRequestMethod("GET");
                    connection.setRequestProperty("Accept", "application/vnd.github+json");
                    connection.setRequestProperty("User-Agent", "BandUndBummelAndroid/" + currentVersion);
                    int status = connection.getResponseCode();
                    prefs.edit().putLong("last_check", System.currentTimeMillis()).apply();
                    if (status != 200) return;

                    String body = readStream(connection.getInputStream());
                    JSONObject release = new JSONObject(body);
                    String tag = release.optString("tag_name", "");
                    int[] remoteParts = parseVersion(tag);
                    if (remoteParts == null || compareVersions(remoteParts, currentParts) <= 0) return;

                    String remoteVersion = tag.trim();
                    if (remoteVersion.startsWith("v") || remoteVersion.startsWith("V")) {
                        remoteVersion = remoteVersion.substring(1);
                    }
                    if (
                        remoteVersion.equals(dismissedVersion)
                            && System.currentTimeMillis() - dismissedAt < UPDATE_REMIND_INTERVAL_MS
                    ) {
                        return;
                    }

                    // Passende APK (Mobil oder TV) bevorzugen, sonst zur Release-Seite führen.
                    String downloadUrl = RELEASES_URL;
                    JSONArray assets = release.optJSONArray("assets");
                    if (assets != null) {
                        String expectedName =
                            (tvMode ? "band-und-bummel-android-tv-" : "band-und-bummel-android-")
                                + remoteVersion
                                + ".apk";
                        for (int i = 0; i < assets.length(); i++) {
                            JSONObject asset = assets.optJSONObject(i);
                            if (asset == null) continue;
                            String name = asset.optString("name", "");
                            String assetUrl = asset.optString("browser_download_url", "");
                            if (
                                name.equals(expectedName)
                                    && assetUrl.startsWith(DOWNLOAD_URL_PREFIX)
                            ) {
                                downloadUrl = assetUrl;
                                break;
                            }
                        }
                    }

                    final String targetUrl = downloadUrl;
                    final String finalRemoteVersion = remoteVersion;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            if (isFinishing()) return;
                            if (Build.VERSION.SDK_INT >= 17 && isDestroyed()) return;
                            showUpdateDialog(finalRemoteVersion, currentVersion, targetUrl);
                        }
                    });
                } catch (Exception ignored) {
                    // Kein Netz oder API nicht erreichbar: still ignorieren.
                } finally {
                    if (connection != null) connection.disconnect();
                }
            }
        }).start();
    }

    private void showUpdateDialog(
        final String remoteVersion,
        String currentVersion,
        final String downloadUrl
    ) {
        AlertDialog dialog = new AlertDialog.Builder(this)
            .setTitle("Update verfügbar")
            .setMessage(
                "Version "
                    + remoteVersion
                    + " von Band & Bummel ist verfügbar. Installiert ist Version "
                    + currentVersion
                    + ".\n\nZum Aktualisieren die neue APK herunterladen und installieren."
            )
            .setPositiveButton(
                "Herunterladen",
                new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int which) {
                        openExternal(Uri.parse(downloadUrl));
                    }
                }
            )
            .setNeutralButton(
                "Alle Versionen",
                new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int which) {
                        openExternal(Uri.parse(RELEASES_URL));
                    }
                }
            )
            .setNegativeButton(
                "Später",
                new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int which) {
                        getSharedPreferences(UPDATE_PREFS, MODE_PRIVATE)
                            .edit()
                            .putString("dismissed_version", remoteVersion)
                            .putLong("dismissed_at", System.currentTimeMillis())
                            .apply();
                    }
                }
            )
            .create();
        dialog.setOnShowListener(
            new DialogInterface.OnShowListener() {
                @Override
                public void onShow(DialogInterface d) {
                    if (d instanceof AlertDialog) {
                        // Auf Android TV liegt der Fokus direkt auf "Herunterladen".
                        ((AlertDialog) d)
                            .getButton(AlertDialog.BUTTON_POSITIVE)
                            .requestFocus();
                    }
                }
            }
        );
        dialog.show();
    }

    private void showOfflinePage(WebView view) {
        progressBar.setVisibility(View.GONE);
        view.loadUrl(OFFLINE_URL);
    }

    private void injectTvNavigation(WebView view) {
        try {
            InputStream input = getAssets().open("tv-nav.js");
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[4096];
            int read;
            while ((read = input.read(chunk)) != -1) {
                buffer.write(chunk, 0, read);
            }
            input.close();
            view.evaluateJavascript(buffer.toString("UTF-8"), null);
        } catch (Exception ignored) {
            // Die Seite bleibt auch ohne D-Pad-Skript per Touch/Maus bedienbar.
        }
    }

    private boolean handleNavigation(Uri uri) {
        String scheme = uri.getScheme();
        String host = uri.getHost();
        if (
            ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme))
                && HOST.equalsIgnoreCase(host)
        ) {
            return false;
        }
        openExternal(uri);
        return true;
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {
            // Kein Handler installiert – externe Links werden still ignoriert.
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
