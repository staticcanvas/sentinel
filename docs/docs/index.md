# 🌌 Vladimir

A **lightweight Intersection Observer utility** to animate and enhance your static site UI.

- 🌠 Add CSS animations on scroll
- 🧠 Minimal configuration
- 💨 Lazy-load assets
- 🔩 Works with any static generator (Jekyll, Astro, Hugo)

---

## 🚀 Quick Start

Include Vladimir via CDN or import it directly:

```html
<script src="vladimir.min.js"></script>
<script>
  const vlad = new Vladimir({ threshold: 0.3 });
  vlad.watch('.fade-in', { addClass: 'animate-fade-in', once: true });
</script>
```

📘 Documentation

👉 See the API Reference