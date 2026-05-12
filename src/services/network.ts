import CryptoJS from 'crypto-js';

export async function getWifiHash(): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    
    // We use a public IP as a proxy for "same network"
    // In a real local-only app we might use WebRTC local IP discovery but that's complex and browser-restricted
    const response = await fetch('https://api.ipify.org?format=json', { signal: controller.signal });
    clearTimeout(timeoutId);
    
    const data = await response.json();
    const ip = data.ip;
    // Hash the IP to create a unique identifier for this "local" network
    return CryptoJS.SHA256(ip).toString().substring(0, 16);
  } catch (error) {
    console.error('Failed to get network ID, using fallback:', error);
    return 'local-mesh-relay';
  }
}
