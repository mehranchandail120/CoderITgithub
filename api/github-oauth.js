// POST /api/github-oauth
// Body: { "code": "..." }   (the ?code= GitHub redirected back with)
// Response: { "access_token": "..." }
//
// Exchanges a GitHub OAuth authorization code for an access token. This
// is the only place the Client Secret is ever used — it lives here as a
// Vercel environment variable and never reaches the app. The app only
// ever sees the resulting access_token.
//
// Env vars required on this Vercel project:
//   GITHUB_CLIENT_ID     — same Client ID baked into github_service.dart
//   GITHUB_CLIENT_SECRET — from the OAuth App's "Client secrets" section

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ message: 'Use POST.' });
    return;
  }

  const { code } = req.body || {};
  if (!code) {
    res.status(400).json({ message: 'code is required.' });
    return;
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    res.status(500).json({ message: 'OAuth server is misconfigured.' });
    return;
  }

  try {
    const ghResp = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    const data = await ghResp.json();

    if (data.error) {
      res.status(400).json({
        message: data.error_description || data.error,
      });
      return;
    }
    if (!data.access_token) {
      res.status(502).json({ message: 'GitHub did not return an access token.' });
      return;
    }

    res.status(200).json({ access_token: data.access_token });
  } catch (e) {
    res.status(502).json({ message: `Could not reach GitHub: ${e.message}` });
  }
};
