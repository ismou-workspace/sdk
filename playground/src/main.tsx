import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './catalogue/app.tsx';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('No #root in the page.');

createRoot(root).render(
  <StrictMode>
    <App path={window.location.pathname} />
  </StrictMode>,
);
