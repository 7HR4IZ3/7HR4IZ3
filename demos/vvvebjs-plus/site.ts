/** A made-up plant shop, laid out like the project's own album page. */
const plant = (name: string, title: string, text: string, price: string) => `
        <div class="col">
          <div class="card shadow-sm">
            <img class="card-img-top" src="pictures/${name}.svg" alt="${title}">
            <div class="card-body">
              <h5 class="card-title">${title}</h5>
              <p class="card-text">${text}</p>
              <div class="d-flex justify-content-between align-items-center">
                <a href="#" class="btn btn-sm btn-outline-primary">Add to basket</a>
                <small class="text-muted">${price}</small>
              </div>
            </div>
          </div>
        </div>`;

const shell = (title: string, main: string) => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="description" content="Plants for people who forget">
    <title>${title}</title>
    <link href="page.css" rel="stylesheet">
    <style>
      body { --bs-primary: #2f6b46; --bs-primary-rgb: 47, 107, 70; --bs-link-color-rgb: 47, 107, 70; }
      .btn-primary { --bs-btn-bg: #2f6b46; --bs-btn-border-color: #2f6b46; --bs-btn-hover-bg: #24543a; --bs-btn-hover-border-color: #24543a; }
      .btn-outline-primary { --bs-btn-color: #2f6b46; --bs-btn-border-color: #2f6b46; --bs-btn-hover-bg: #2f6b46; --bs-btn-hover-border-color: #2f6b46; }
      .hero { background: #e9f0e4; }
      .navbar.bg-dark { background: #1d2b22 !important; }
    </style>
  </head>
  <body>

<header id="header">
  <div class="navbar navbar-dark bg-dark shadow-sm">
    <div class="container">
      <a href="#" class="navbar-brand d-flex align-items-center">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true" class="me-2" viewBox="0 0 24 24"><path d="M12 21v-9M12 12C12 7 8 4 3 4c0 5 4 8 9 8ZM12 15c0-4 3-7 9-7 0 5-4 7-9 7Z"/></svg>
        <strong>Fern &amp; Fig</strong>
      </a>
    </div>
  </div>
</header>
${main}
  </body>
</html>`;

export const pages: Record<string, string> = {
  blank: '<!DOCTYPE html><html><head><title>My page</title><link href="page.css" rel="stylesheet"></head><body><section class="container py-5"><h1>Hello World</h1></section></body></html>',
  "index.html": shell("Fern & Fig", `
<main id="main">
  <section class="hero py-5 text-center" title="hero">
    <div class="container py-lg-4">
      <h1 class="fw-light">Plants that forgive you</h1>
      <p class="lead text-muted">Hard to kill, easy to love. Potted on Wednesday, at your door on Thursday.</p>
      <p>
        <a href="#" class="btn btn-primary my-2">Pick a plant</a>
        <a href="#" class="btn btn-secondary my-2">Care notes</a>
      </p>
    </div>
  </section>

  <section class="py-5 bg-light" title="plants">
    <div class="container">
      <div class="row row-cols-1 row-cols-sm-2 row-cols-md-3 g-3">${plant("fern", "Window fern", "Likes steam. Put it in the bathroom and take the credit.", "$18")}${plant("cactus", "Barrel cactus", "Water it when you remember. It won't tell anyone.", "$12")}${plant("fig", "Fiddle fig", "Leans to the light. Turn it round on Sundays.", "$34")}
      </div>
    </div>
  </section>
</main>

<footer id="footer" class="text-muted py-4">
  <div class="container">
    <p class="mb-1">Fern &amp; Fig is a made-up shop.</p>
  </div>
</footer>
`),
  "care.html": shell("Care notes", `
<main id="main">
  <section class="container py-5" title="care notes">
    <h1 class="fw-light">Care notes</h1>
    <p class="lead text-muted">Three rules, and the third is to stop worrying.</p>
    <ul class="list-group">
      <li class="list-group-item">Touch the soil. Dry? Water it.</li>
      <li class="list-group-item">Brown tips mean thirsty. Yellow leaves mean drowned.</li>
      <li class="list-group-item">Leave it alone for a week.</li>
    </ul>
  </section>
</main>
`),
  "journal/pots.html": shell("Repotting day", `
<main id="main">
  <section class="container py-5" title="repotting">
    <div class="row g-4 align-items-center">
      <div class="col-md-5"><img class="img-fluid rounded" src="pictures/fig.svg" alt="A fig in its pot"></div>
      <div class="col-md-7">
        <h1 class="fw-light">Repotting day</h1>
        <p>One pot bigger, never two. Shake off the old soil, settle the roots, and water until it runs out of the bottom.</p>
        <a href="#" class="btn btn-primary">See the pots</a>
      </div>
    </div>
  </section>
</main>
`),
};
