
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Amplify } from 'aws-amplify'
import 'aws-amplify/auth/enable-oauth-listener'
import './index.css'
import App from './App.tsx'

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'ap-southeast-2_BpyA6o5xr',
      userPoolClientId: '75ot2soq36smpc2a6puc0d2hi7',
      loginWith: {
        oauth: {
          domain: 'ap-southeast-2bpya6o5xr.auth.ap-southeast-2.amazoncognito.com',
          scopes: ['openid', 'email', 'profile'],
          redirectSignIn: ['https://codevault-dfg.pages.dev/'],
redirectSignOut: ['https://codevault-dfg.pages.dev/'],
          responseType: 'code',
        },
      },
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
