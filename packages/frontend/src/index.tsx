import React from 'react'
import ReactDOM from 'react-dom'
import './index.scss'
import App from './screens/home'
import { ErrorBoundary } from './components'
import Strings from './localization/strings'
import reportWebVitals from './reportWebVitals'

const container = document.getElementById('root')

if (!container) {
  // Better than React's "target container is not a DOM element" if index.html
  // and the bundle ever drift apart.
  throw new Error('Could not mount: no #root element in the document')
}

ReactDOM.render(
  <React.StrictMode>
    <ErrorBoundary fallback={<p className="error">{Strings.errors.loading}</p>}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
  container,
)

// Pass a handler to start measuring performance, for example
// reportWebVitals(console.log). Learn more: https://bit.ly/CRA-vitals
reportWebVitals()
