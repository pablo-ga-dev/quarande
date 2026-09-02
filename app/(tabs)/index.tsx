import React, { useRef } from "react";
import { useURL } from "expo-linking";
import { Linking, StatusBar, StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

const WEBSITE_URL = "https://quarande.es";
const ENTRY_URL = `${WEBSITE_URL}/app-entry`;

// Only these slugs (and user-panel subroutes) may ever be loaded in the WebView.
function isAllowedPath(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  return (
    path === "/app-entry" ||
    path === "/user-panel" ||
    path.startsWith("/user-panel/")
  );
}

function isAllowedHost(hostname: string) {
  return hostname === "quarande.es" || hostname === "www.quarande.es";
}

function getWebsiteUrl(incomingUrl: string | null) {
  if (!incomingUrl) {
    return ENTRY_URL;
  }

  try {
    const url = new URL(incomingUrl);

    if (
      url.protocol === "https:" &&
      isAllowedHost(url.hostname) &&
      isAllowedPath(url.pathname)
    ) {
      return url.toString();
    }

    if (url.protocol === "quarande:") {
      const path = [url.hostname, url.pathname]
        .filter(Boolean)
        .join("/")
        .replace(/\/{2,}/g, "/")
        .replace(/^\//, "");

      if (isAllowedPath(`/${path}`)) {
        return `${WEBSITE_URL}/${path}${url.search}${url.hash}`;
      }
    }
  } catch {}

  return ENTRY_URL;
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const incomingUrl = useURL();
  const websiteUrl = getWebsiteUrl(incomingUrl);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={["top"]}>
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

            try {
              const parsed = new URL(url);
              if (parsed.protocol === "about:") {
                return true;
              }
              return (
                isAllowedHost(parsed.hostname) && isAllowedPath(parsed.pathname)
              );
            } catch {
              return false;
            }
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
