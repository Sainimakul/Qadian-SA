"use client";

import { createContext, useContext, useEffect } from "react";
import theme from "@/theme";

export const ThemeContext = createContext({ theme });

export function ThemeProvider({ children }) {
  useEffect(() => {
    const root = document.documentElement;
    const { colors, radius, shadow } = theme;

    // Colors
    root.style.setProperty("--color-primary",             colors.primary);
    root.style.setProperty("--color-primary-hover",       colors.primaryHover);
    root.style.setProperty("--color-primary-light",       colors.primaryLight);
    root.style.setProperty("--color-primary-foreground",  colors.primaryForeground);

    root.style.setProperty("--color-secondary",           colors.secondary);
    root.style.setProperty("--color-secondary-hover",     colors.secondaryHover);
    root.style.setProperty("--color-secondary-light",     colors.secondaryLight);
    root.style.setProperty("--color-secondary-foreground",colors.secondaryForeground);

    root.style.setProperty("--color-accent",              colors.accent);
    root.style.setProperty("--color-accent-hover",        colors.accentHover);
    root.style.setProperty("--color-accent-light",        colors.accentLight);

    root.style.setProperty("--color-background",          colors.background);
    root.style.setProperty("--color-foreground",          colors.foreground);

    root.style.setProperty("--color-surface",             colors.surface);
    root.style.setProperty("--color-surface-hover",       colors.surfaceHover);
    root.style.setProperty("--color-surface-muted",       colors.surfaceMuted);

    root.style.setProperty("--color-sidebar",             colors.sidebar);
    root.style.setProperty("--color-sidebar-hover",       colors.sidebarHover);
    root.style.setProperty("--color-sidebar-active",      colors.sidebarActive);
    root.style.setProperty("--color-sidebar-text",        colors.sidebarText);
    root.style.setProperty("--color-sidebar-text-active", colors.sidebarTextActive);
    root.style.setProperty("--color-sidebar-border",      colors.sidebarBorder);

    root.style.setProperty("--color-header",              colors.header);
    root.style.setProperty("--color-header-border",       colors.headerBorder);

    root.style.setProperty("--color-border",              colors.border);
    root.style.setProperty("--color-border-focus",        colors.borderFocus);

    root.style.setProperty("--color-text-primary",        colors.textPrimary);
    root.style.setProperty("--color-text-secondary",      colors.textSecondary);
    root.style.setProperty("--color-text-muted",          colors.textMuted);

    root.style.setProperty("--color-success",             colors.success);
    root.style.setProperty("--color-warning",             colors.warning);
    root.style.setProperty("--color-danger",              colors.danger);
    root.style.setProperty("--color-info",                colors.info);

    // Radius
    root.style.setProperty("--radius-sm",   radius.sm);
    root.style.setProperty("--radius-md",   radius.md);
    root.style.setProperty("--radius-lg",   radius.lg);
    root.style.setProperty("--radius-full", radius.full);

    // Shadows
    root.style.setProperty("--shadow-sm", shadow.sm);
    root.style.setProperty("--shadow-md", shadow.md);
    root.style.setProperty("--shadow-lg", shadow.lg);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
