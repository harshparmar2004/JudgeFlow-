export function isInAppBrowser(): boolean {
  const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
  
  // Rules for in-app browsers
  const rules = [
    'WebView',
    '(iPhone|iPod|iPad)(?!.*Safari/)',
    'Android.*(wv|.0.0.0)',
    'Linux; U; Android',
    'FBAN', 'FBAV', // Facebook
    'Instagram', // Instagram
    'LinkedInApp', // LinkedIn
    'Snapchat', // Snapchat
    'Twitter', // Twitter
    'Line', // Line
    'WeChat', // WeChat
    'TikTok', // TikTok
  ];

  const regex = new RegExp(`(${rules.join('|')})`, 'ig');
  return Boolean(ua.match(regex));
}
