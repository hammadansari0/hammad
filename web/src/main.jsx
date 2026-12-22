import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './index.css';
import App from './App';

const root = document.getElementById('root');
const embedded = document.getElementById('site-data');
const wrap = (data) => (
  <StrictMode>
    <App data={data} />
  </StrictMode>
);

if (embedded) {
  // Published pages arrive already rendered; just make them interactive.
  hydrateRoot(root, wrap(JSON.parse(embedded.textContent)));
} else {
  // `npm run dev` only: ask the local API for this page's content.
  fetch(`/api/site?path=${encodeURIComponent(window.location.pathname)}`)
    .then((res) => res.json())
    .then((data) => createRoot(root).render(wrap(data)));
}
