// The DOM React renders into, and MasonKit's elements. Must load first.
import './dom';
import { Application } from '@nativescript/core';
import { startReactApp } from '@nativescript-community/react';
import { OverlayProvider, Toast } from '@heroui/react';
import { AppShell } from './components/AppShell';

function App() {
  return (
    <OverlayProvider>
      <AppShell />
      <Toast.Provider />
    </OverlayProvider>
  );
}

startReactApp({ Application, root: App });
