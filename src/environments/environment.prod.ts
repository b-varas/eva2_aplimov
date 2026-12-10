const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const environment = {
  production: true,
  firebase: firebaseConfig,
  apiUrl: 'https://jsonplaceholder.typicode.com',
  autoSyncIntervalMs: 30_000,
};
