import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import Demo from './Demo.jsx';
import './access.js';
import './lights.js';

// The page text is plain HTML in index.html so search engines can read it. Only the demo runs in React.
const root = document.createElement('div');
createRoot(root).render(
  <Demo portal={(node, id) => createPortal(node, document.getElementById(id))} />,
);
document.querySelector('.demo-wait')?.remove();
