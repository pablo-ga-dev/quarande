import React, { useCallback, useEffect, useRef } from "react";
import { useURL } from "expo-linking";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import {
  BackHandler,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewNavigation } from "react-native-webview";
import type { ShouldStartLoadRequest } from "react-native-webview/lib/WebViewTypes";

const WEBSITE_URL = "https://quarande.es";
const ENTRY_URL = `${WEBSITE_URL}/app-entry`;
const BRAND_COLOR = "#0e7bf6";
const BACKGROUND_COLOR = "#ffffff";
// Si la web tarda demasiado, quitamos la pantalla de carga igualmente.
const SPLASH_MAX_MS = 8000;

// Schemes que se abren con la app correspondiente del sistema.
const EXTERNAL_SCHEMES = ["whatsapp:", "tel:", "mailto:", "sms:", "geo:", "maps:"];

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: true, duration: 300 });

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

function openExternally(url: string) {
  Linking.openURL(url).catch(() => {});
}

function handleNavigation(request: ShouldStartLoadRequest) {
  const { url } = request;

  // iframes de terceros (pagos, captcha, mapas, vídeos...) deben poder cargar.
  if (request.isTopFrame === false) {
    return true;
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (parsed.protocol === "about:" || parsed.protocol === "blob:" || parsed.protocol === "data:") {
    return true;
  }

  if (EXTERNAL_SCHEMES.includes(parsed.protocol)) {
    openExternally(url);
    return false;
  }

  if (parsed.protocol === "http:" || parsed.protocol === "https:") {
    if (isAllowedHost(parsed.hostname)) {
      // Dentro de quarande.es solo se muestran la entrada y el panel de usuario.
      return parsed.protocol === "https:" && isAllowedPath(parsed.pathname);
    }

    // Enlaces a otras webs: se abren en el navegador del teléfono.
    openExternally(url);
    return false;
  }

  return false;
}

// window.open no abre ventanas nuevas en la WebView: navegamos en la misma.
const INJECTED_BEFORE_LOAD = `
  (function() {
    window.open = function(url) {
      if (url) { window.location.href = url; }
      return null;
    };
  })();
  true;
`;

function ErrorView({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>No se ha podido cargar Quarande</Text>
      <Text style={styles.errorText}>
        Comprueba tu conexión a internet e inténtalo de nuevo.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
      >
        <Text style={styles.retryText}>Reintentar</Text>
      </Pressable>
    </View>
  );
}

export default function App() {
  const webViewRef = useRef<React.ComponentRef<typeof WebView>>(null);
  const canGoBackRef = useRef(false);
  const incomingUrl = useURL();
  const websiteUrl = getWebsiteUrl(incomingUrl);

  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(hideSplash, SPLASH_MAX_MS);
    return () => clearTimeout(timer);
  }, [hideSplash]);

  // Botón/gesto "atrás" de Android: vuelve atrás en la web en vez de cerrar la app.
  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBackRef.current) {
        webViewRef.current?.goBack();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, []);

  const onNavigationStateChange = useCallback((state: WebViewNavigation) => {
    canGoBackRef.current = state.canGoBack;
  }, []);

  const reload = useCallback(() => {
    webViewRef.current?.reload();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.container} edges={["top", "bottom", "left", "right"]}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === "android" ? "padding" : undefined}
          enabled={Platform.OS === "android"}
        >
          <WebView
            ref={webViewRef}
            source={{ uri: websiteUrl }}
            style={styles.webView}
            containerStyle={styles.webView}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={["*"]}
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            mixedContentMode="compatibility"
            setSupportMultipleWindows={false}
            allowsBackForwardNavigationGestures
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            cacheEnabled={false}
            pullToRefreshEnabled={false}
            textZoom={100}
            userAgent="QuarandeApp/userAgent"
            injectedJavaScriptBeforeContentLoaded={INJECTED_BEFORE_LOAD}
            onShouldStartLoadWithRequest={handleNavigation}
            onNavigationStateChange={onNavigationStateChange}
            onLoadEnd={hideSplash}
            onError={hideSplash}
            renderError={() => <ErrorView onRetry={reload} />}
            // Si el sistema mata el proceso de la web (poca memoria), recargamos.
            onRenderProcessGone={reload}
            onContentProcessDidTerminate={reload}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_COLOR,
  },
  webView: {
    flex: 1,
    backgroundColor: BACKGROUND_COLOR,
  },
  errorContainer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: BACKGROUND_COLOR,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111111",
    textAlign: "center",
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: "#555555",
    textAlign: "center",
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: BRAND_COLOR,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  retryButtonPressed: {
    opacity: 0.8,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
