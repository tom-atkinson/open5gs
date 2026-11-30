import React, { Component } from "react";
import PropTypes from "prop-types";
import axios from "axios";
import styled from "styled-components";

const Page = styled.div`
  padding: 2rem;
  min-height: 100%;
  background: #f1f3f5;
  box-sizing: border-box;
`;

const Heading = styled.h1`
  margin: 0 0 0.5rem;
  font-size: 1.8rem;
  color: #212529;
`;

const Subtitle = styled.div`
  color: #868e96;
  margin-bottom: 1.5rem;
  font-size: 0.85rem;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
`;

const Card = styled.div`
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 1.25rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
`;

const Label = styled.div`
  color: #868e96;
  font-size: 0.85rem;
  margin-bottom: 0.75rem;
`;

const Value = styled.div`
  font-size: 2rem;
  font-weight: 600;
  color: #4263eb;
`;

const Section = styled.h2`
  font-size: 1.2rem;
  color: #343a40;
  margin: 1.5rem 0 1rem;
`;

const Status = styled.span`
  color: ${(p) => (p.online ? "#2f9e44" : "#e03131")};
  font-weight: 500;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;

  th,
  td {
    padding: 0.85rem;
    text-align: left;
    border-bottom: 1px solid #e9ecef;
  }

  th {
    color: #868e96;
    font-weight: 500;
  }
`;

const Warning = styled.div`
  padding: 1rem;
  margin-bottom: 1rem;
  background: #fff3bf;
  color: #856404;
  border-radius: 6px;
`;

const fields = [
  ["Connected gNodeBs", "gnb"],
  ["Connected eNodeBs", "enb"],
  ["Provisioned subscribers", "provisionedSubscribers"],
  ["Registered 5G UEs", "registered5g"],
  ["5G RAN UE contexts", "ranUe5g"],
  ["4G RAN UE contexts", "ranUe4g"],
  ["PDU sessions", "pduSessions"],
  ["LTE sessions", "lteSessions"],
  ["UPF sessions", "upfSessions"],
  ["PFCP sessions", "pfcpSessions"],
  ["Active SMF UEs", "activeSmfUes"],
  ["QoS flows", "qosFlows"],
];

class Overview extends Component {
  static propTypes = {
    session: PropTypes.object.isRequired,
  };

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
      // Retrieve the current authenticated session
      const sessionResponse = await axios.get("/api/auth/session", {
        timeout: 6000,
        cancelToken: this.cancelSource.token,
      });

      const authToken = sessionResponse.data.authToken;

      if (!authToken) {
        if (this.active) {
          this.setState({
            error: "Not authenticated. Please sign in again.",
          });
        }

        return;
      }

      if (!this.active) return;

      // Request live monitoring data
      const response = await axios.get("/api/monitor/overview", {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        timeout: 6000,
        cancelToken: this.cancelSource.token,
      });

      if (this.active) {
        this.setState({
          data: response.data,
          error: null,
        });
      }
    } catch (error) {
      if (this.active) {
        const unauthorized = error.response && error.response.status === 401;

        this.setState({
          error: unauthorized
            ? "Authentication failed. Please sign in again."
            : "Monitoring API unavailable.",
        });
      }
    } finally {
      if (this.active) {
        this.timer = setTimeout(this.refresh, 2000);
      }
    }
  };

  render() {
    const { data, error } = this.state;

    const overview = data ? data.overview : {};

    return (
      <Page>
        <Heading>Network Monitor</Heading>

        <Subtitle>
          {error
            ? "Connection interrupted"
            : data
              ? "Live monitoring"
              : "Connecting to core..."}
          {" | "}
          Refresh interval: 2 seconds
          {data && (
            <span>
              {" | Last updated: "}
              {new Date(data.timestamp).toLocaleTimeString()}
            </span>
          )}
        </Subtitle>

        {error && (
          <Warning>
            {error}
            {data && " Displaying last known values."}
          </Warning>
        )}

        <Grid>
          {fields.map(([label, key]) => (
            <Card key={key}>
              <Label>{label}</Label>
              <Value>{overview[key] == null ? "—" : overview[key]}</Value>
            </Card>
          ))}
        </Grid>

        <Section>Core endpoint connectivity</Section>

        <Card>
          <Table>
            <thead>
              <tr>
                <th>Network function</th>
                <th>Status</th>
                <th>Response time</th>
              </tr>
            </thead>

            <tbody>
              {data &&
                data.health.map((item) => (
                  <tr key={item.name}>
                    <td>{item.name}</td>
                    <td>
                      <Status online={item.reachable}>
                        {item.reachable ? "Reachable" : "Unavailable"}
                      </Status>
                    </td>
                    <td>{item.latency == null ? "—" : `${item.latency} ms`}</td>
                  </tr>
                ))}
            </tbody>
          </Table>
        </Card>

        <Section>Registered subscribers by slice</Section>

        <Card>
          <Table>
            <thead>
              <tr>
                <th>PLMN</th>
                <th>S-NSSAI</th>
                <th>Registered UEs</th>
              </tr>
            </thead>

            <tbody>
              {data &&
                data.slices &&
                data.slices.map((slice, index) => (
                  <tr key={index}>
                    <td>{slice.labels.plmnid || "—"}</td>
                    <td>{slice.labels.snssai || "—"}</td>
                    <td>{slice.value}</td>
                  </tr>
                ))}

              {(!data || !data.slices || !data.slices.length) && (
                <tr>
                  <td colSpan="3">No slice metrics available</td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card>
      </Page>
    );
  }
}

export default Overview;
