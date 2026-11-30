import { Component } from "react";
import axios from "axios";
import { fetchMonitor } from "./api";

class LiveData extends Component {
  state = {
    data: null,
    error: null,
  };

  componentDidMount() {
    this.active = true;
    this.refresh();
  }

  componentWillUnmount() {
    this.active = false;
    clearTimeout(this.timer);

    if (this.cancelSource) {
      this.cancelSource.cancel();
    }
  }

  refresh = async () => {
    this.cancelSource = axios.CancelToken.source();

    try {
      const data = await fetchMonitor(
        this.props.endpoint,
        this.cancelSource.token,
        this.props.params || {},
      );

      if (this.active) {
        this.setState({
          data,
          error: null,
        });
      }
    } catch (error) {
      if (this.active && !axios.isCancel(error)) {
        this.setState({
          error: "Unable to refresh monitoring data",
        });
      }
    } finally {
      if (this.active) {
        this.timer = setTimeout(this.refresh, this.props.interval || 2000);
      }
    }
  };

  render() {
    return this.props.children(this.state);
  }
}

export default LiveData;
