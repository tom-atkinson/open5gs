
import React, { Component } from 'react';
import LiveData from './LiveData';

import {
  Page, Grid, Card, Label, Value,
  Search, TableWrapper, Table,
  LinkButton, Button, FilterBar, Filter,
  Status, Warning, DetailGrid, display
} from './styles';

const filters = [
  'All',
  'Registered',
  'Connected',
  'Idle',
  'Deregistered'
];

function formatAmbr(value) {
  return typeof value === 'number'
    ? `${value / 1000000} Mbps`
    : '—';
}

function formatSlice(slice) {
  if (!slice) return '—';

  const sd = !slice.sd || slice.sd === 'ffffff'
    ? 'Not specified'
    : slice.sd;

  return `SST ${slice.sst}, SD ${sd}`;
}

function getSessions(ue, source) {
  if (!source.reachable) return null;

  const record = (source.items || []).find(
    item => item.supi === ue.supi
  );

  return record ? record.pdu || [] : null;
}

function Details({ fields }) {
  return (
    <DetailGrid>
      {fields.map(([label, value]) => (
        <div key={label}>
          <Label>{label}</Label>
          <strong>{display(value)}</strong>
        </div>
      ))}
    </DetailGrid>
  );
}

class LiveUes extends Component {
  state = {
    search: '',
    filter: 'All',
    selected: null,
    section: 'General'
  };

  renderDetails(ue, pduSource) {
    const { section } = this.state;

    const gnb = ue.gnb || {};
    const location = ue.location || {};
    const tai = location.nr_tai || {};
    const cgi = location.nr_cgi || {};
    const security = ue.security || {};
    const ambr = ue.ambr || {};
    const sessions = getSessions(ue, pduSource);

    return (
      <Card>
        <Button onClick={() =>
          this.setState({ selected: null })
        }>
          Close details
        </Button>

        <h3>{ue.supi}</h3>

        <FilterBar>
          {[
            'General',
            'Sessions',
            'Location',
            'Security',
            'Slices'
          ].map(name => (
            <Filter
              key={name}
              active={section === name}
              onClick={() =>
                this.setState({ section: name })
              }
            >
              {name}
            </Filter>
          ))}
        </FilterBar>

        {section === 'General' && (
          <Details fields={[
            ['SUPI', ue.supi],
            ['SUCI', ue.suci],
            ['PEI', ue.pei],
            ['GUTI', ue.guti],
            ['Registration', ue.mm_state],
            ['Connection', ue.cm_state],
            ['Serving gNodeB', gnb.gnb_id],
            ['PDU sessions', ue.pdu_sessions_count],
            ['Uplink AMBR', formatAmbr(ambr.uplink)],
            ['Downlink AMBR', formatAmbr(ambr.downlink)]
          ]}/>
        )}

        {section === 'Location' && (
          <Details fields={[
            ['PLMN', tai.plmn],
            ['TAC', tai.tac],
            ['TAC (hex)', tai.tac_hex],
            ['NR Cell Identity', cgi.nci],
            ['Last known gNodeB', cgi.gnb_id],
            ['Cell ID', cgi.cell_id],
            ['AMF UE NGAP ID', gnb.amf_ue_ngap_id],
            ['RAN UE NGAP ID', gnb.ran_ue_ngap_id],
            ['SCTP stream', gnb.ostream_id]
          ]}/>
        )}

        {section === 'Security' && (
          <Details fields={[
            ['Encryption algorithm', security.enc],
            ['Integrity algorithm', security.int],
            ['Security context',
              security.valid === undefined
                ? 'Unknown'
                : security.valid ? 'Valid' : 'Invalid']
          ]}/>
        )}

        {section === 'Slices' && (
          <div>
            <h4>Requested slices</h4>

            {(ue.requested_slices || []).map((s, i) => (
              <p key={i}>{formatSlice(s)}</p>
            ))}

            <h4>Allowed slices</h4>

            {(ue.allowed_slices || []).map((s, i) => (
              <p key={i}>{formatSlice(s)}</p>
            ))}
          </div>
        )}

        {section === 'Sessions' && (
          <div>
            {sessions === null && (
              <Warning>
                No matching SMF record on the current
                page, or SMF information unavailable.
              </Warning>
            )}

            {sessions && sessions.length === 0 && (
              <p>No PDU sessions reported.</p>
            )}

            {(sessions || []).map(session => (
              <Card key={session.psi}>
                <h4>PDU Session {session.psi}</h4>

                <Details fields={[
                  ['DNN', session.dnn],
                  ['IPv4 address', session.ipv4],
                  ['IPv6 address', session.ipv6],
                  ['State', session.pdu_state],
                  ['Slice', formatSlice(session.snssai)],
                  ['QoS flows',
                    Array.isArray(session.qos_flows)
                      ? session.qos_flows.length
                      : null]
                ]}/>

                <h4>QoS flows</h4>

                <Table>
                  <thead>
                    <tr>
                      <th>QFI</th>
                      <th>5QI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(session.qos_flows || []).map(qos => (
                      <tr key={qos.qfi}>
                        <td>{display(qos.qfi)}</td>
                        <td>{display(qos['5qi'])}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>
            ))}
          </div>
        )}
      </Card>
    );
  }

  renderContent = ({ data, error }) => {
    const { search, filter, selected } = this.state;

    if (!data) {
      return (
        <Page>
          <h2>Live UEs</h2>
          {error || 'Loading UE information...'}
        </Page>
      );
    }

    const ues = data.ue5g.items || [];

    const registered = ues.filter(
      ue => ue.mm_state === 'registered'
    );

    const connected = ues.filter(
      ue => ue.cm_state === 'connected'
    );

    const idle = registered.filter(
      ue => ue.cm_state === 'idle'
    );

    const filtered = ues.filter(ue => {
      const sessions = getSessions(ue, data.pdu) || [];

      const searchable = [
        ue.supi,
        ue.pei,
        ue.guti,
        (ue.gnb || {}).gnb_id,
        ...sessions.map(s => s.ipv4),
        ...sessions.map(s => s.dnn)
      ].join(' ').toLowerCase();

      if (!searchable.includes(search.toLowerCase())) {
        return false;
      }

      switch (filter) {
        case 'Registered':
          return ue.mm_state === 'registered';
        case 'Connected':
          return ue.cm_state === 'connected';
        case 'Idle':
          return ue.mm_state === 'registered' &&
            ue.cm_state === 'idle';
        case 'Deregistered':
          return ue.mm_state === 'deregistered';
        default:
          return true;
      }
    });

    const detail = ues.find(
      ue => ue.supi === selected
    );

    return (
      <Page>
        <h2>Live UEs</h2>

        <Label>
          Last response: {
            new Date(data.timestamp).toLocaleTimeString()
          }
        </Label>

        <br/>

        {error && (
          <Warning>{error}. Showing previous data.</Warning>
        )}

        {!data.ue5g.reachable && (
          <Warning>AMF information unavailable</Warning>
        )}

        {!data.pdu.reachable && (
          <Warning>SMF session information unavailable</Warning>
        )}

        <Grid>
          {[
            ['5G UE contexts', ues.length],
            ['Registered', registered.length],
            ['Connected', connected.length],
            ['Registered idle', idle.length]
          ].map(([label, value]) => (
            <Card key={label}>
              <Label>{label} on this page</Label>
              <Value>
                {data.ue5g.reachable ? value : '—'}
              </Value>
            </Card>
          ))}
        </Grid>

        <Card>
          <h3>5G subscribers</h3>

          <Search
            placeholder="Search IMSI, IP, DNN or gNodeB..."
            value={search}
            onChange={e => this.setState({
              search: e.target.value
            })}
          />

          <FilterBar>
            {filters.map(name => (
              <Filter
                key={name}
                active={filter === name}
                onClick={() => this.setState({
                  filter: name
                })}
              >
                {name}
              </Filter>
            ))}
          </FilterBar>

          <TableWrapper>
            <Table>
              <thead>
                <tr>
                  <th>IMSI / SUPI</th>
                  <th>Registration</th>
                  <th>Connection</th>
                  <th>gNodeB</th>
                  <th>IPv4 address</th>
                  <th>Sessions</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map(ue => {
                  const sessions =
                    getSessions(ue, data.pdu);

                  return (
                    <tr key={ue.supi}>
                      <td>
                        <LinkButton onClick={() =>
                          this.setState({
                            selected: ue.supi,
                            section: 'General'
                          })
                        }>
                          {ue.supi.replace(/^imsi-/, '')}
                        </LinkButton>
                      </td>

                      <td>
                        <Status tone={
                          ue.mm_state === 'registered'
                            ? 'green' : 'grey'
                        }>
                          {display(ue.mm_state)}
                        </Status>
                      </td>

                      <td>
                        <Status tone={
                          ue.cm_state === 'connected'
                            ? 'blue' : 'grey'
                        }>
                          {display(ue.cm_state)}
                        </Status>
                      </td>

                      <td>
                        {display((ue.gnb || {}).gnb_id)}
                      </td>

                      <td>
                        {display(
                          (sessions || [])
                            .map(s => s.ipv4)
                            .filter(Boolean)
                            .join(', ')
                        )}
                      </td>

                      <td>
                        {display(ue.pdu_sessions_count)}
                      </td>
                    </tr>
                  );
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      {data.ue5g.reachable
                        ? 'No matching UE contexts'
                        : 'UE information unavailable'}
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </TableWrapper>
        </Card>

        {detail && this.renderDetails(detail, data.pdu)}

        <Card>
          <h3>4G subscribers</h3>
          {!data.ue4g.reachable
            ? 'MME information unavailable'
            : `${data.ue4g.items.length} LTE UE contexts
               on this page`}
        </Card>
      </Page>
    );
  };

  render() {
    return (
      <LiveData endpoint="ues">
        {this.renderContent}
      </LiveData>
    );
  }
}

export default LiveUes;

