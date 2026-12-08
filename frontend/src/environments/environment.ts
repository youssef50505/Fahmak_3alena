export const environment = {
  production: false,
  /**
   * Backend endpoint that returns a ZEGOCLOUD Kit Token for the current room:
   *   GET {zegoTokenEndpoint}?roomID=..&userID=..&userName=..  ->  { "token": "..." }
   * The token must be signed on the server with ZEGOCLOUD_SERVER_SECRET.
   * The server secret must never be shipped to the browser.
   */
  zegoTokenEndpoint: '/api/video/token'
};
