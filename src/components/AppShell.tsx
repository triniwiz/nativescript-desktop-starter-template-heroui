import * as React from 'react';
import { useState } from 'react';
import { Screen } from '@nativescript/core';
import { Alert, Avatar, Button, Chip, Drawer, Dropdown, Label, Separator, Tooltip } from '@heroui/react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/lib/theme';
import { navigate } from '@/navigation';
import { ComponentsPage } from '@/pages/ComponentsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { LoginPage } from '@/pages/LoginPage';

const pages = {
  dashboard: { title: 'Dashboard', icon: '▤', Page: DashboardPage },
  components: { title: 'Components', icon: '◆', Page: ComponentsPage },
  settings: { title: 'Settings', icon: '⚙', Page: SettingsPage },
};

type PageKey = keyof typeof pages;

/** Below this width the sidebar becomes a drawer. There are no media queries, so the shell measures itself. */
const COMPACT_BREAKPOINT = 768;

/**
 * Shows a page's render error in place of the page. Without it, an error in
 * any component unmounts the whole app.
 */
class PageErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>This page failed to render</Alert.Title>
          <Alert.Description>{String(this.state.error.message ?? this.state.error)}</Alert.Description>
        </Alert.Content>
      </Alert>
    );
  }
}

function NavItem({ isActive, icon, children, onPress }: { isActive?: boolean; icon: string; children: React.ReactNode; onPress: () => void }) {
  return (
    <div
      className={cn(
        'flex h-9 flex-row items-center gap-2.5 rounded-2xl px-3',
        isActive ? 'bg-default' : 'hover:bg-default/60 active:bg-default/60',
      )}
      onClick={onPress}
    >
      <span className={cn('w-4 text-center text-sm', isActive ? 'text-foreground' : 'text-muted')}>{icon}</span>
      <span className={cn('flex-1 text-sm', isActive ? 'font-medium text-foreground' : 'text-muted')}>{children}</span>
    </div>
  );
}

/** The sidebar's content: shown as a column on wide windows, in a Drawer on narrow ones. */
function SidebarContent({ page, onNavigate }: { page: PageKey; onNavigate: (page: PageKey) => void }) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-row items-center gap-2.5 px-2 pt-1">
        <div className="flex size-8 items-center justify-center rounded-xl bg-accent">
          <span className="text-sm font-bold text-accent-foreground">A</span>
        </div>
        <div className="flex flex-1 flex-col">
          <span className="text-sm font-semibold text-foreground">Acme Inc</span>
          <span className="text-xs text-muted">Enterprise</span>
        </div>
        <Chip size="sm" variant="soft" color="accent">
          Pro
        </Chip>
      </div>
      <div className="flex flex-col gap-1">
        <span className="px-3 pb-1 text-xs font-medium text-muted">Platform</span>
        {(Object.keys(pages) as PageKey[]).map((key) => (
          <NavItem key={key} icon={pages[key].icon} isActive={key === page} onPress={() => onNavigate(key)}>
            {pages[key].title}
          </NavItem>
        ))}
      </div>
      <div className="flex-1" />
      <Separator />
      <Dropdown>
        <Dropdown.Trigger className="self-stretch">
          <div className="flex flex-row items-center gap-2.5 rounded-2xl p-2 active:bg-default/60">
            <Avatar size="sm" color="accent" variant="soft">
              <Avatar.Fallback>JD</Avatar.Fallback>
            </Avatar>
            <div className="flex flex-1 flex-col">
              <span className="text-sm font-medium text-foreground">Jane Doe</span>
              <span className="text-xs text-muted">jane@example.com</span>
            </div>
          </div>
        </Dropdown.Trigger>
        <Dropdown.Popover placement="top start">
          <Dropdown.Menu
            onAction={(key) => {
              if (key === 'settings') onNavigate('settings');
              if (key === 'logout') navigate(LoginPage);
            }}
          >
            <Dropdown.Item id="settings" textValue="Settings">
              <Label>Settings</Label>
            </Dropdown.Item>
            <Dropdown.Item id="logout" textValue="Sign out" variant="danger">
              <Label>Sign out</Label>
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </div>
  );
}

/** The app's frame: a sidebar to switch pages, and a header over the page. */
export function AppShell() {
  const [page, setPage] = useState<PageKey>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Start from the screen's width, then follow the shell's own width as the window resizes.
  const [width, setWidth] = useState(() => Screen.mainScreen.widthDIPs);
  const compact = width < COMPACT_BREAKPOINT;
  const { appearance, toggle } = useTheme();
  const { title, Page } = pages[page];
  const go = (key: PageKey) => {
    setPage(key);
    setDrawerOpen(false);
  };

  return (
    <div
      className="flex size-full flex-row bg-background"
      onLayoutChanged={(event: any) => {
        const next = event.object.getActualSize().width;
        if (next > 0) setWidth(next);
      }}
    >
      {compact ? (
        <Drawer isOpen={drawerOpen} onOpenChange={setDrawerOpen}>
          <Drawer.Backdrop>
            <Drawer.Content placement="left">
              <Drawer.Dialog className="w-72 p-3 pt-12">
                <SidebarContent page={page} onNavigate={go} />
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
      ) : (
        <div className="flex w-64 shrink-0 flex-col border-r border-border bg-background-secondary p-3">
          <SidebarContent page={page} onNavigate={go} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-row items-center gap-2 border-b border-border px-4 py-2.5">
          {compact && (
            <Button isIconOnly variant="ghost" size="sm" onPress={() => setDrawerOpen(true)}>
              <span className="text-center text-base text-foreground">☰</span>
            </Button>
          )}
          <span className="flex-1 text-base font-medium text-foreground">{title}</span>
          <Tooltip delay={500}>
            <Tooltip.Trigger>
              <Button isIconOnly variant="tertiary" size="sm" onPress={toggle}>
                <span className="text-center text-sm text-foreground">{appearance === 'dark' ? '☀' : '☾'}</span>
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content placement="bottom">{appearance === 'dark' ? 'Light mode' : 'Dark mode'}</Tooltip.Content>
          </Tooltip>
        </header>
        {/* Keyed by page, so each page opens at the top. */}
        <scroll key={page} className="min-h-0 flex-1">
          <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
            <PageErrorBoundary key={page}>
              <Page />
            </PageErrorBoundary>
          </main>
        </scroll>
      </div>
    </div>
  );
}
