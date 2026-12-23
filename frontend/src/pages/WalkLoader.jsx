import React, { Component, Suspense, useState, useEffect } from "react";

function Wait({ title }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(timer);
  }, []);
  return <section style={{background:"#201009",color:"#fff2df",padding:30}} role="status">
    Loading {title}… {slow && <a style={{color:"#ff9844"}} href="/food-walk">Reload Food Walk</a>}
  </section>;
}

export default class WalkLoader extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) {
    console.error("Food Walk failed to load", this.props.title, error, info.componentStack);
  }
  render() {
    const { title, children } = this.props;
    if (this.state.failed) return <section role="alert" style={{background:"#201009",color:"#fff2df",padding:30}}>
      Couldn’t open {title}. <a style={{color:"#ff9844"}} href="/food-walk">Reload Food Walk</a> · <a style={{color:"#ff9844"}} href="/">Home</a>
    </section>;
    return <Suspense fallback={<Wait title={title} />}>{children}</Suspense>;
  }
}
