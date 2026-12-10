import { Component } from 'react';

// Fängt Render-Crashes und zeigt eine lesbare Meldung statt weißem Screen
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('App-Crash:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: 'system-ui' }}>
          <h2>Ups — da ist etwas gecrasht</h2>
          <p style={{ color: '#666' }}>{String(this.state.error?.message || this.state.error)}</p>
          <button
            onClick={() => { localStorage.removeItem('sr_token'); window.location.href = '/login'; }}
          >Neu laden / Neu anmelden</button>
        </div>
      );
    }
    return this.props.children;
  }
}
