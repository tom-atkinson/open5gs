
import React, { Component } from 'react';
import LiveData from './LiveData';

import {
  Page, Grid, Card, Label, Value,
  Search, TableWrapper, Table,
  LinkButton, Button, Status,
  Warning, DetailGrid, display
} from './styles';

class Sessions extends Component {
  state = {
    search: '',
    selected: null
  };

  renderDetails(session) {
    const n3 = session.n3 || {};
    const gnb = n3.gnb || {};
    const upf = n3.upf || {};
    const slice = session.snssai || {};

    return (
      <Card>
        <Button onClick={() =>
          this.setState({ selected: null })
        }>
          Close details
        </Button>

        <h3>PDU Session {session.psi}</h3>

        <DetailGrid>
          {[
            ['SUPI', session.supi],
            ['DNN', session.dnn],
            ['IPv4 address', session.ipv4],
            ['IPv6 address', session.ipv6],
            ['PDU state', session.pdu_state],
            ['SST', slice.sst],
            ['SD', slice.sd === 'ffffff'
              ? 'Not specified' : slice.sd]
          ].map(([label, value]) => (
            <div key={label}>
              <Label>{label}</Label>
              <strong>{display(value)}</strong>
            </div>
          ))}
        </DetailGrid>

        <h3>N3 GTP-U tunnel</h3>

        <Grid>
          <Card>
            <h4>gNodeB endpoint</h4>
            <Label>Address</Label>
            <p>{display(gnb.addr)}</p>
            <Label>Downlink TEID</Label>
            <p>{display(gnb.teid)}</p>
          </Card>

          <Card>
            <h4>UPF endpoint</h4>
            <Label>Address</Label>
            <p>{display(upf.addr)}</p>
            <Label>Uplink TEID</Label>
            <p>{display(upf.teid)}</p>
            <Label>PDR ID</Label>
            <p>{display(upf.pdr_id)}</p>
          </Card>
        </Grid>

        <h3>QoS flows</h3>

        <Table>
          <thead>
            <tr>
              <th>QFI</th>
              <th>5QI</th>
            </tr>
          </thead>
          <tbody>
            {(session.qos_flows || []).map(flow => (
              <tr key={flow.qfi}>
                <td>{display(flow.qfi)}</td>
                <td>{display(flow['5qi'])}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    );
  }

  renderContent = ({ data, error }) => {
    const { search, selected } = this.state;

    if (!data) {
      return (
        <Page>
          <h2>Sessions</h2>
          {error || 'Loading sessions...'}
        </Page>
      );
    }

    const source = data.pdu;
    const sessions = [];

    (source.items || []).forEach(ue => {
      (ue.pdu || []).forEach(session => {
        sessions.push({
          ...session,
          supi: ue.supi,
          key: `${ue.supi}-${session.psi}`
        });
      });
    });

    const active = sessions.filter(
      session => session.pdu_state === 'active'
    );

    const qosFlows = sessions.reduce(
      (sum, session) =>
        sum + (session.qos_flows || []).length,
      0
    );

    const filtered = sessions.filter(session =>
      [
        session.supi,
        session.ipv4,
        session.ipv6,
        session.dnn,
        session.psi
      ].join(' ').toLowerCase()
        .includes(search.toLowerCase())
    );

    const detail = sessions.find(
      session => session.key === selected
    );

    return (
      <Page>
        <h2>Sessions</h2>

        <Label>
          Last response: {
            new Date(data.timestamp).toLocaleTimeString()
          }
        </Label>

        <br/>

        {error && (
          <Warning>{error}. Showing previous data.</Warning>
        )}

        {!source.reachable && (
          <Warning>SMF information unavailable</Warning>
        )}

        <Grid>
          {[
            ['PDU sessions', sessions.length],
            ['Active PDU sessions', active.length],
            ['Reported QoS flows', qosFlows]
          ].map(([label, value]) => (
            <Card key={label}>
              <Label>{label} on this page</Label>
              <Value>
                {source.reachable ? value : '—'}
              </Value>
            </Card>
          ))}
        </Grid>

        <Card>
          <h3>PDU sessions</h3>

          <Search
            placeholder="Search IMSI, IP address or DNN..."
            value={search}
            onChange={e => this.setState({
              search: e.target.value
            })}
          />

          <TableWrapper>
            <Table>
              <thead>
                <tr>
                  <th>Subscriber</th>
                  <th>PSI</th>
                  <th>DNN</th>
                  <th>IPv4 address</th>
                  <th>SST</th>
                  <th>QoS flows</th>
                  <th>State</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map(session => (
                  <tr key={session.key}>
                    <td>
                      <LinkButton onClick={() =>
                        this.setState({
                          selected: session.key
                        })
                      }>
                        {session.supi.replace(/^imsi-/, '')}
                      </LinkButton>
                    </td>

                    <td>{display(session.psi)}</td>
                    <td>{display(session.dnn)}</td>
                    <td>{display(session.ipv4)}</td>
                    <td>
                      {display((session.snssai || {}).sst)}
                    </td>
                    <td>
                      {Array.isArray(session.qos_flows)
                        ? session.qos_flows.length : '—'}
                    </td>
                    <td>
                      <Status tone={
                        session.pdu_state === 'active'
                          ? 'green' : 'grey'
                      }>
                        {display(session.pdu_state)}
                      </Status>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="7">
                      {source.reachable
                        ? 'No matching PDU sessions'
                        : 'Session information unavailable'}
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </TableWrapper>
        </Card>

        {detail && this.renderDetails(detail)}
      </Page>
    );
  };

  render() {
    return (
      <LiveData endpoint="sessions">
        {this.renderContent}
      </LiveData>
    );
  }
}

export default Sessions;

