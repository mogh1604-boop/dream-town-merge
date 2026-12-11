package com.dreamtown.merge;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.webkit.WebResourceErrorCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

public class MainActivity extends Activity {
    private static final String TAG = "Ghazamaza";
    private static final int NOTIFICATION_PERMISSION_REQUEST = 7021;
    private static final int PROFILE_IMAGE_PICKER_REQUEST = 7023;
    private static final String CHANNEL_ID = "ghazamaza_updates";
    private static final String START_URL = "https://appassets.androidplatform.net/assets/www/index.html";

    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private ValueCallback<Uri[]> pendingImageChooser;
    private boolean pageReady = false;
    private boolean activityDestroyed = false;
    private int rendererRecoveryCount = 0;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(23, 74, 69));
        getWindow().setNavigationBarColor(Color.rgb(23, 74, 69));
        applyImmersiveMode();

        createNotificationChannel();
        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        createAndLoadWebView();
    }

    /**
     * The legacy immersive flags are supported across the complete minSdk range.
     * Avoid direct modern window-inset API calls so older OEM Android builds do not
     * need to resolve newer framework APIs while creating the Activity.
     */
    private void applyImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            );
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            );
        }
    }

    private void createAndLoadWebView() {
        if (activityDestroyed || isFinishing()) return;

        WebView view = new WebView(this);
        webView = view;
        pageReady = false;
        view.setBackgroundColor(Color.rgb(251, 247, 239));
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);

        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadsImagesAutomatically(true);
        settings.setBlockNetworkImage(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        view.addJavascriptInterface(new GameBridge(), "VillaShahrAndroid");
        view.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback,
                                             FileChooserParams fileChooserParams) {
                if (pendingImageChooser != null) {
                    pendingImageChooser.onReceiveValue(null);
                }
                pendingImageChooser = callback;

                Intent picker;
                if (Build.VERSION.SDK_INT >= 33) {
                    picker = new Intent(MediaStore.ACTION_PICK_IMAGES);
                    picker.setType("image/*");
                } else {
                    picker = new Intent(Intent.ACTION_GET_CONTENT);
                    picker.addCategory(Intent.CATEGORY_OPENABLE);
                    picker.setType("image/*");
                }

                try {
                    startActivityForResult(picker, PROFILE_IMAGE_PICKER_REQUEST);
                } catch (Exception firstError) {
                    try {
                        Intent fallback = new Intent(Intent.ACTION_GET_CONTENT);
                        fallback.addCategory(Intent.CATEGORY_OPENABLE);
                        fallback.setType("image/*");
                        startActivityForResult(fallback, PROFILE_IMAGE_PICKER_REQUEST);
                    } catch (Exception secondError) {
                        Log.w(TAG, "No image picker available", secondError);
                        pendingImageChooser = null;
                        callback.onReceiveValue(null);
                        return false;
                    }
                }
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.d(TAG, "WebView " + message.messageLevel() + ": "
                        + message.message() + " (" + message.sourceId() + ":"
                        + message.lineNumber() + ")");
                return true;
            }
        });

        view.setWebViewClient(new WebViewClientCompat() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView webView, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageStarted(WebView webView, String url, android.graphics.Bitmap favicon) {
                if (webView == MainActivity.this.webView) pageReady = false;
            }

            @Override
            public void onPageFinished(WebView webView, String url) {
                if (webView == MainActivity.this.webView) pageReady = true;
            }

            @Override
            public void onReceivedError(WebView webView, WebResourceRequest request,
                                        WebResourceErrorCompat error) {
                super.onReceivedError(webView, request, error);
                if (request != null && request.isForMainFrame()) {
                    Log.e(TAG, "Main page load failed: " + error.getDescription());
                    pageReady = false;
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                Log.e(TAG, "WebView renderer exited. crashed="
                        + (detail != null && detail.didCrash()));
                if (webView != MainActivity.this.webView) return true;

                rendererRecoveryCount++;
                if (pendingImageChooser != null) {
                    pendingImageChooser.onReceiveValue(null);
                    pendingImageChooser = null;
                }
                detachAndDestroyWebView(webView);
                if (rendererRecoveryCount <= 2 && !activityDestroyed && !isFinishing()) {
                    createAndLoadWebView();
                } else {
                    showRecoveryScreen();
                }
                return true;
            }
        });

        setContentView(view);
        view.loadUrl(START_URL);
    }

    private void detachAndDestroyWebView(WebView view) {
        pageReady = false;
        if (view == null) return;
        try {
            ViewGroup parent = (ViewGroup) view.getParent();
            if (parent != null) parent.removeView(view);
        } catch (Exception ignored) {
            // The renderer may already have detached the view.
        }
        try {
            view.stopLoading();
            view.removeJavascriptInterface("VillaShahrAndroid");
            view.destroy();
        } catch (Exception ignored) {
            Log.w(TAG, "WebView cleanup completed with a non-fatal error");
        }
        if (webView == view) webView = null;
    }

    private void showRecoveryScreen() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(android.view.Gravity.CENTER);
        layout.setPadding(32, 32, 32, 32);
        layout.setBackgroundColor(Color.rgb(251, 247, 239));

        TextView message = new TextView(this);
        message.setText("برای محافظت از اطلاعات بازی، اجرای صفحه متوقف شد.\nلطفاً دوباره تلاش کن.");
        message.setTextColor(Color.rgb(41, 68, 61));
        message.setTextSize(17);
        message.setGravity(android.view.Gravity.CENTER);
        layout.addView(message);

        Button retry = new Button(this);
        retry.setText("اجرای دوباره غذامذا");
        retry.setOnClickListener(v -> {
            rendererRecoveryCount = 0;
            createAndLoadWebView();
        });
        layout.addView(retry);
        setContentView(layout);
    }

    private final class GameBridge {
        @JavascriptInterface
        public boolean isSystemSilentMode() {
            AudioManager audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            return audio == null || audio.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
        }

        @JavascriptInterface
        public boolean requestNotifications() {
            if (Build.VERSION.SDK_INT < 33) return true;
            if (ContextCompat.checkSelfPermission(MainActivity.this,
                    Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
                return true;
            }
            runOnUiThread(() -> {
                if (!activityDestroyed) {
                    ActivityCompat.requestPermissions(MainActivity.this,
                            new String[]{Manifest.permission.POST_NOTIFICATIONS},
                            NOTIFICATION_PERMISSION_REQUEST);
                }
            });
            return false;
        }

        @JavascriptInterface
        public void cancelNotification() {
            runOnUiThread(() -> cancelPendingNotification());
        }

        @JavascriptInterface
        public void scheduleNotification(String title, String body, long delayMs) {
            runOnUiThread(() -> {
                if (activityDestroyed || isFinishing()) return;
                if (Build.VERSION.SDK_INT >= 33
                        && ContextCompat.checkSelfPermission(MainActivity.this,
                        Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    return;
                }
                Intent intent = new Intent(MainActivity.this, NotificationReceiver.class);
                intent.putExtra("title", title);
                intent.putExtra("body", body);
                PendingIntent pending = PendingIntent.getBroadcast(MainActivity.this, 7022,
                        intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                AlarmManager alarm = (AlarmManager) getSystemService(ALARM_SERVICE);
                if (alarm != null) {
                    alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,
                            System.currentTimeMillis() + Math.max(60_000L, delayMs), pending);
                }
            });
        }
    }

    private void cancelPendingNotification() {
        Intent intent = new Intent(this, NotificationReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(this, 7022, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarm = (AlarmManager) getSystemService(ALARM_SERVICE);
        if (alarm != null) alarm.cancel(pending);
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) manager.cancel(7022);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID,
                    "خبرهای غذامذا", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("یادآوری آماده‌شدن سفارش‌ها و محصولات ایستگاه‌های غذامذا");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == PROFILE_IMAGE_PICKER_REQUEST) {
            if (pendingImageChooser != null) {
                Uri selected = resultCode == RESULT_OK && data != null ? data.getData() : null;
                pendingImageChooser.onReceiveValue(
                        selected != null ? new Uri[]{selected} : null);
                pendingImageChooser = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    protected void onPause() {
        WebView current = webView;
        if (current != null) {
            if (pageReady) {
                try {
                    current.evaluateJavascript(
                            "(function(){window.__ghazamazaScheduleNotification&&window.__ghazamazaScheduleNotification();"
                                    + "window.__ghazamazaPauseAudio&&window.__ghazamazaPauseAudio();})()", null);
                } catch (Exception error) {
                    Log.w(TAG, "Could not pause game scripts", error);
                }
            }
            current.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        applyImmersiveMode();
        cancelPendingNotification();
        WebView current = webView;
        if (current != null) {
            current.onResume();
            if (pageReady) {
                current.evaluateJavascript(
                        "(function(){window.__ghazamazaResumeAudio&&window.__ghazamazaResumeAudio();})()", null);
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyImmersiveMode();
    }

    @Override
    public void onBackPressed() {
        WebView current = webView;
        if (current == null || !pageReady) {
            finish();
            return;
        }
        current.evaluateJavascript(
                "(function(){var ok=!!(window.__ghazamazaCanHandleBack&&window.__ghazamazaCanHandleBack());"
                        + "if(ok)window.dispatchEvent(new Event('gameback'));return ok;})()",
                handled -> {
                    if (!"true".equals(handled) && !isFinishing()) finish();
                });
    }

    @Override
    protected void onDestroy() {
        activityDestroyed = true;
        if (pendingImageChooser != null) {
            pendingImageChooser.onReceiveValue(null);
            pendingImageChooser = null;
        }
        WebView current = webView;
        webView = null;
        if (current != null) detachAndDestroyWebView(current);
        super.onDestroy();
    }
}
