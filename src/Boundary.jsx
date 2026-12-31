import { Component } from "react";
export default class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <section role="alert">
        <h2>Workspace unavailable</h2>
        <p>Reload this page to retry loading its data and components.</p>
        <button onClick={() => window.location.reload()}>Reload page</button>
      </section>
    ) : (
      this.props.children
    );
  }
}
