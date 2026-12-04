import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import MovieDetails from './MovieDetails.jsx';
import Community from './Community.jsx';
import ExploreMovies from './ExploreMovies.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/movie/:id" element={<MovieDetails />} />
        <Route path="/community" element={<Community />} />
        <Route path="/explore" element={<ExploreMovies />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

