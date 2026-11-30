import React, { Component } from "react";
import styled from "styled-components";
import axios from "axios";
import { fetchMonitor } from "./api";

const Page = styled.div`
  padding: 2rem;
  color: #343a40;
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
`;

const Label = styled.div`
  color: #868e96;
  font-size: 0.85rem;
`;

const Value = styled.div`
  font-size: 2rem;
  font-weight: 600;
  color: #4263eb;
  margin-top: 0.5rem;
`;

const Search = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 0.8rem;
  border: 1px solid #dee2e6;
  border-radius: 5px;
  margin-bottom: 1rem;
  font-size: 0.9rem;
`;

const TableWrapper = styled.div`
  overflow-x: auto;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;

  th,
  td {
    padding: 1rem;
    text-align: left;
    border-bottom: 1px solid #e9ecef;
  }

  th {
    background: #f8f9fa;
    color: #495057;
    white-space: nowrap;
  }

  tbody tr:hover {
    background: #f8f9fa;
    cursor: pointer;
  }
`;

const Status = styled.span`
  color: ${(p) => (p.connected ? "#2b8a3e" : "#e67700")};
  font-weight: 600;
`;

const Warning = styled.div`
  padding: 1rem;
  margin-bottom: 1rem;
  background: #fff9db;
  color: #856404;
  border-radius: 5px;
`;

const DetailGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1.5rem;
`;

const Button = styled.button`
  border: 1px solid #dee2e6;
  background: white;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
`;

const NodeLink = styled.button`
  border: none;
  background: transparent;
  padding: 0;
  color: #4263eb;
  font-size: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
    color: #364fc7;
  }
`;

function normaliseGnb(node) {
  const ng = node.ng || {};
  const sctp = ng.sctp || {};

  return {
    key: `5g-${node.plmn}-${node.gnb_id}`,
    id: node.gnb_id,
    name: node.name || `gNB-${node.gnb_id}`,
    technology: "5G NR",
    plmn: node.plmn,
    peer: sctp.peer,
    connected: ng.setup_success === true,
    ues: node.num_connected_ues,
    streams: sctp.max_out_streams,
    port: (node.network || {}).ngap_port,
    core: (node.network || {}).amf_name,
    trackingAreas: node.supported_ta_list || [],
  };
}

function display(value) {
  return value === null || value === undefined ? "—" : value;
}

class RanNodes extends Component {
  state = {
    data: null,
    search: "",
    selected: null,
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
      const data = await fetchMonitor("ran", this.cancelSource.token);

      if (this.active) {
        this.setState({ data, error: null });
      }
    } catch (error) {
      if (this.active && !axios.isCancel(error)) {
        this.setState({
          error: "Unable to refresh RAN information",
        });
      }
    } finally {
      if (this.active) {
        this.timer = setTimeout(this.refresh, 2000);
      }
    }
  };

  render() {
    const { data, search, selected, error } = this.state;

    if (!data) {
      return (
        <Page>
          <h2>RAN Nodes</h2>
          {error || "Loading RAN information..."}
        </Page>
      );
    }

    const gnb = data.gnb;
    const enb = data.enb;

    const nodes = (gnb.items || []).map(normaliseGnb);

    const filtered = nodes.filter((node) =>
      [node.name, node.id, node.peer, node.plmn, node.technology]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    );

    const detail = nodes.find((node) => node.key === selected);

    return (
      <Page>
        <h2>RAN Nodes</h2>

        <Label>
          Last successful update:{" "}
          {new Date(data.timestamp).toLocaleTimeString()}
        </Label>

        <br />

        {error && <Warning>{error}</Warning>}

        {!gnb.reachable && <Warning>AMF information unavailable</Warning>}

        {!enb.reachable && <Warning>MME information unavailable</Warning>}

        <Grid>
          <Card>
            <Label>gNodeBs on this page</Label>
            <Value>{gnb.reachable ? gnb.items.length : "—"}</Value>
          </Card>

          <Card>
            <Label>eNodeBs on this page</Label>
            <Value>{enb.reachable ? enb.items.length : "—"}</Value>
          </Card>

          <Card>
            <Label>Connected 5G UEs on this page</Label>
            <Value>
              {gnb.reachable
                ? nodes.reduce((sum, n) => sum + (n.ues || 0), 0)
                : "—"}
            </Value>
          </Card>
        </Grid>

        <Card>
          <h3>5G RAN nodes</h3>

          <Search
            placeholder="Search by name, ID, IP or PLMN..."
            value={search}
            onChange={(e) =>
              this.setState({
                search: e.target.value,
              })
            }
          />

          <TableWrapper>
            <Table>
              <thead>
                <tr>
                  <th>Node name</th>
                  <th>ID</th>
                  <th>Technology</th>
                  <th>SCTP peer</th>
                  <th>PLMN</th>
                  <th>UEs</th>
                  <th>NG Setup</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((node) => (
                  <tr
                    key={node.key}
                    onClick={() =>
                      this.setState({
                        selected: node.key,
                      })
                    }
                  >
                    <td>
                      <NodeLink
                        type="button"
                        onClick={() =>
                          this.setState({
                            selected: node.key,
                          })
                        }
                      >
                        {node.name}
                      </NodeLink>
                    </td>
                    <td>{node.id}</td>
                    <td>{node.technology}</td>
                    <td>{display(node.peer)}</td>
                    <td>{display(node.plmn)}</td>
                    <td>{display(node.ues)}</td>
                    <td>
                      <Status connected={node.connected}>
                        {node.connected ? "Successful" : "Not established"}
                      </Status>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="7">
                      {!gnb.reachable
                        ? "RAN information unavailable"
                        : "No matching gNodeBs"}
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </TableWrapper>
        </Card>

        {detail && (
          <Card style={{ marginTop: "1.5rem" }}>
            <Button
              onClick={() =>
                this.setState({
                  selected: null,
                })
              }
            >
              Close details
            </Button>

            <h3>{detail.name}</h3>

            <DetailGrid>
              {[
                ["gNodeB ID", detail.id],
                ["PLMN", detail.plmn],
                ["Serving AMF", detail.core],
                ["NGAP port", detail.port],
                ["SCTP peer", detail.peer],
                ["Outbound streams", detail.streams],
                ["Connected UEs", detail.ues],
                [
                  "Tracking areas",
                  detail.trackingAreas.map((ta) => ta.tac).join(", "),
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <Label>{label}</Label>
                  <strong>{display(value)}</strong>
                </div>
              ))}
            </DetailGrid>
          </Card>
        )}

        <Card style={{ marginTop: "1.5rem" }}>
          <h3>4G RAN nodes</h3>

          {!enb.reachable
            ? "MME information unavailable"
            : enb.items.length === 0
              ? "No eNodeBs connected"
              : `${enb.items.length} eNodeBs detected.
                 Detailed LTE view pending.`}
        </Card>
      </Page>
    );
  }
}

export default RanNodes;
