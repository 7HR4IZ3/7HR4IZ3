// What the project writes for each service it knows: one file to start, one to come back to, one to read the tokens. These are written the same way, for the made-up services.
import { json, type RequestHandler } from '@sveltejs/kit';
import { createOAuthHandler } from '$lib/oauth/base-handler';
import { createCallbackHandler } from '$lib/oauth/base-callback-handler';

export const start = (provider: string): RequestHandler => createOAuthHandler({
  provider,
  authUrl: `https://${provider}.example/authorize`,
  clientIdKey: `${provider.toUpperCase()}_CLIENT_ID`
});

export const callback = (provider: string): RequestHandler => createCallbackHandler({
  provider,
  tokenUrl: `https://${provider}.example/token`,
  clientIdKey: `${provider.toUpperCase()}_CLIENT_ID`,
  clientSecretKey: `${provider.toUpperCase()}_CLIENT_SECRET`,
  // the tokens page reads a list
  transformTokenResponse: (response) => [{ ...response, expiry_date: Date.now() + response.expires_in * 1000 }] as any
});

// as src/routes/api/oauth/google/tokens/+server.ts
export const tokens = (provider: string): RequestHandler => async ({ cookies }) => {
  const tokensStr = cookies.get(`${provider}_oauth_tokens`);

  if (!tokensStr) {
    return new Response('No tokens found', { status: 404 });
  }

  const tokens = JSON.parse(tokensStr);

  // Return the tokens to the client
  return json(tokens);
};
