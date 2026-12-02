'use strict';
buildNavbar('guide');
// Highlight active TOC link on scroll
const sections = document.querySelectorAll('.guide-section');
const tocLinks  = document.querySelectorAll('.guide-toc a');
const observer  = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      tocLinks.forEach(l => { l.style.color = ''; });
      const active = document.querySelector(`.guide-toc a[href="#${e.target.id}"]`);
      if (active) active.style.color = 'var(--teal-br)';
    }
  });
}, { rootMargin:'-60px 0px -80% 0px' });
sections.forEach(s => observer.observe(s));
