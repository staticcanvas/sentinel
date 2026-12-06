if (navigator.clipboard?.writeText) {
  for (const example of document.querySelectorAll('.code-example')) {
    const button = example.querySelector('.copy-code');
    const status = example.querySelector('.copy-status');
    button.hidden = false;
    button.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(example.querySelector('pre').textContent.trimEnd());
        status.textContent = 'Copied';
      } catch {
        status.textContent = 'Select the code to copy it.';
      }
    });
  }
}
