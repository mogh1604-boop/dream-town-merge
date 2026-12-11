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
import android.net.Uri;
import android.provider.MediaStore;
import android.graphics.Color;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

public class MainActivity extends Activity {
    private static final int NOTIFICATION_PERMISSION_REQUEST = 7021;
    private static final int PROFILE_IMAGE_PICKER_REQUEST = 7023;
    private static final String CHANNEL_ID = "villashahr_updates";
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private ValueCallback<Uri[]> pendingImageChooser;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(246,239,226));
        getWindow().setNavigationBarColor(Color.rgb(246,239,226));
        getWindow().getDecorView().setSystemUiVisibility(
            android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        createNotificationChannel();
        assetLoader = new WebViewAssetLoader.Builder().addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(251,247,239));
        webView.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);
        setContentView(webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true); settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(true); settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false); settings.setDisplayZoomControls(false); settings.setMediaPlaybackRequiresUserGesture(false);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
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
                } catch (Exception pickerError) {
                    try {
                        Intent fallbackPicker = new Intent(Intent.ACTION_GET_CONTENT);
                        fallbackPicker.addCategory(Intent.CATEGORY_OPENABLE);
                        fallbackPicker.setType("image/*");
                        startActivityForResult(fallbackPicker, PROFILE_IMAGE_PICKER_REQUEST);
                    } catch (Exception fallbackError) {
                        pendingImageChooser = null;
                        callback.onReceiveValue(null);
                        return false;
                    }
                }
                return true;
            }
        });
        webView.addJavascriptInterface(new Object() {
            @JavascriptInterface public boolean isSystemSilentMode() {
                AudioManager audio=(AudioManager)getSystemService(Context.AUDIO_SERVICE);
                return audio==null || audio.getRingerMode()!=AudioManager.RINGER_MODE_NORMAL;
            }
            @JavascriptInterface public boolean requestNotifications() {
                if (Build.VERSION.SDK_INT < 33) return true;
                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED) return true;
                runOnUiThread(() -> ActivityCompat.requestPermissions(MainActivity.this,new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFICATION_PERMISSION_REQUEST));
                return false;
            }
            @JavascriptInterface public void cancelNotification() { cancelPendingNotification(); }
            @JavascriptInterface public void scheduleNotification(String title,String body,long delayMs) {
                if (Build.VERSION.SDK_INT>=33 && ContextCompat.checkSelfPermission(MainActivity.this,Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) return;
                Intent intent=new Intent(MainActivity.this,NotificationReceiver.class);
                intent.putExtra("title",title); intent.putExtra("body",body);
                PendingIntent pending=PendingIntent.getBroadcast(MainActivity.this,7022,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                AlarmManager alarm=(AlarmManager)getSystemService(ALARM_SERVICE);
                if (alarm!=null) alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,System.currentTimeMillis()+Math.max(60_000L,delayMs),pending);
            }
        },"VillaShahrAndroid");
        webView.setWebViewClient(new WebViewClientCompat() {
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) { return assetLoader.shouldInterceptRequest(request.getUrl()); }
        });
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
    }
    private void cancelPendingNotification() {
        Intent intent=new Intent(this,NotificationReceiver.class);
        PendingIntent pending=PendingIntent.getBroadcast(this,7022,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarm=(AlarmManager)getSystemService(ALARM_SERVICE); if(alarm!=null) alarm.cancel(pending);
        NotificationManager manager=(NotificationManager)getSystemService(NOTIFICATION_SERVICE); if(manager!=null) manager.cancel(7022);
    }
    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT>=26) {
            NotificationChannel channel=new NotificationChannel(CHANNEL_ID,"خبرهای ویلاشهر",NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("یادآوری آماده‌شدن کارگاه‌ها و خبرهای مهم بازی");
            NotificationManager manager=getSystemService(NotificationManager.class); if(manager!=null) manager.createNotificationChannel(channel);
        }
    }
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == PROFILE_IMAGE_PICKER_REQUEST) {
            if (pendingImageChooser != null) {
                Uri selected = resultCode == RESULT_OK && data != null ? data.getData() : null;
                pendingImageChooser.onReceiveValue(selected != null ? new Uri[]{selected} : null);
                pendingImageChooser = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }
    @Override protected void onPause() {
        if(webView!=null){webView.evaluateJavascript("(function(){window.__dreamtownScheduleNotification&&window.__dreamtownScheduleNotification();window.__dreamtownPauseAudio&&window.__dreamtownPauseAudio();})()",null);webView.onPause();}
        super.onPause();
    }
    @Override protected void onResume() { super.onResume(); cancelPendingNotification(); if(webView!=null){webView.onResume();webView.evaluateJavascript("(function(){window.__dreamtownResumeAudio&&window.__dreamtownResumeAudio();})()",null);} }
    @Override public void onBackPressed(){ if(webView==null){super.onBackPressed();return;} webView.evaluateJavascript("(function(){var ok=!!(window.__dreamtownCanHandleBack&&window.__dreamtownCanHandleBack());if(ok)window.dispatchEvent(new Event('gameback'));return ok;})()",handled->{if(!"true".equals(handled))finish();}); }
    @Override protected void onDestroy(){if(pendingImageChooser!=null){pendingImageChooser.onReceiveValue(null);pendingImageChooser=null;}if(webView!=null){webView.destroy();webView=null;}super.onDestroy();}
}
