(async () => {
  try {
    const res = await fetch('https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&auto=format&fit=crop&q=80');
    console.log('Fetch status:', res.status, 'Content-Length:', res.headers.get('content-length'));
  } catch (e) {
    console.error('Fetch error:', e.message);
  }
})();
