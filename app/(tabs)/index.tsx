import React, { useRef } from "react";
import { useURL } from "expo-linking";
import { Linking, StatusBar, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

const WEBSITE_URL = "https://quarande.es";

function getWebsiteUrl(incomingUrl: string | null) {
  if (!incomingUrl) {
    return WEBSITE_URL;
  }

  try {
    const url = new URL(incomingUrl);

    if (
      url.protocol === "https:" &&
      (url.hostname === "quarande.es" || url.hostname === "www.quarande.es")
    ) {
      return url.toString();
    }

    if (url.protocol === "quarande:") {
      const path = [url.hostname, url.pathname]
        .filter(Boolean)
        .join("/")
        .replace(/\/{2,}/g, "/");

      return `${WEBSITE_URL}/${path.replace(/^\//, "")}${url.search}${url.hash}`;
    }
  } catch {}

  return WEBSITE_URL;
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const incomingUrl = useURL();
  const websiteUrl = getWebsiteUrl(incomingUrl);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <WebView
        ref={webViewRef}
        source={{ uri: websiteUrl }}
        style={{ flex: 1 }}
        allowFileAccess={true}
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={["*"]}
        mediaPlaybackRequiresUserAction={false}
        mixedContentMode="always"
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        cacheEnabled={false}
        userAgent="QuarandeApp/userAgent"
        injectedJavaScript={`
          (function() {
            window.open = function(url) {
              window.location.href = url;
            };
          })();
          true;
        `}
        onShouldStartLoadWithRequest={(request) => {
          const url = request.url;
          if (url.startsWith("whatsapp://")) {
            Linking.openURL(url).catch(() => {});
            return false;
          }
          return true;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
