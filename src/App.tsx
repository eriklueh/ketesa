import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { Toaster } from "sonner";

import { router } from "./routerSetup";
import { ThemeProvider } from "./components/layout/ThemeProvider";
import { TranslationProvider, type createI18nSetup } from "./i18n/provider";

const queryClient = new QueryClient();

interface AppProps {
  i18nSetup: Awaited<ReturnType<typeof createI18nSetup>>;
}

export const App = ({ i18nSetup }: AppProps) => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TranslationProvider
          polyglot={i18nSetup.polyglot}
          locale={i18nSetup.locale}
          locales={i18nSetup.locales}
          onLocaleChange={i18nSetup.onLocaleChange}
        >
          <RouterProvider router={router} />
          <Toaster position="bottom-right" richColors closeButton />
        </TranslationProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
