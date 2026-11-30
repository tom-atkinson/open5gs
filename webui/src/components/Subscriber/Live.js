import React, { Component } from 'react';
import styled from 'styled-components';

import LiveData from '../Monitor/LiveData';

const Panel = styled.div`
  padding: 1.5rem;
  background: #f8f9fa;
  border-radius: 6px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-gap: 12px;
  margin-bottom: 20px;
`;

const Field = styled.div`
  background: white;
  border: 1px solid #e9ecef;
  border-radius: 5px;
  padding: 12px;
  overflow-wrap: break-word;
`;

const Label = styled.div`
  font-size: 11px;
  color: #868e96;
  text-transform: uppercase;
  margin-bottom: 6px;
`;

const Value = styled.div`
  font-size: 15px;
  font-weight: 500;
  color: #343a40;
`;

const Status = styled.span`
  display: inline-block;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  color: ${props => props.positive ? '#2b8a3e' : '#495057'};
  background: ${props => props.positive ? '#d3f9d8' : '#e9ecef'};
`;

const Section = styled.div`
  margin-top: 20px;
`;

const Heading = styled.h3`
  font-size: 15px;
  color: #343a40;
  margin: 0 0 12px;
`;

const Session = styled.div`
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  padding: 15px;
  margin-bottom: 12px;
`;

const Message = styled.div`
  padding: 12px;
  margin-bottom: 12px;
  background: #fff3bf;
  color: #664d03;
  border-radius: 4px;
`;

const Timestamp = styled.div`
  margin-top: 15px;
  font-size: 11px;
  color: #868e96;
`;

function display(value) {
  return value === undefined ||
    value === null ||
    value === ''
    ? '—'
    : String(value);
}

function field(label, value) {
  return (
    <Field key={label}>
      <Label>{label}</Label>
      <Value>{display(value)}</Value>
    </Field>
  );
}

function rate(value) {
  return typeof value === 'number'
    ? `${value / 1000000} Mbps`
    : '—';
}

function sourceState(source) {
  if (!source || !source.reachable || !source.complete) {
    return 'Unknown';
  }

  if (!source.found) {
    return 'No known context';
  }

  return 'Context available';
}

class Live extends Component {
  renderData = ({ data, error }) => {
    if (!data) {
      return (
        <Panel>
          {error || 'Loading live subscriber information...'}
        </Panel>
      );
    }

    const ue = data.ue5g.item || {};
    const location = ue.location || {};
    const tai = location.nr_tai || {};
    const cgi = location.nr_cgi || {};
    const gnb = ue.gnb || {};
    const security = ue.security || {};
    const ambr = ue.ambr || {};

    const sessionsKnown =
      data.pdu.reachable && data.pdu.complete;

    const sessions =
      data.pdu.item && Array.isArray(data.pdu.item.pdu)
        ? data.pdu.item.pdu
        : [];

    const activeSessions = sessions.filter(
      session => session.pdu_state === 'active'
    );

    const registration =
      ue.mm_state || sourceState(data.ue5g);

    const connection =
      ue.cm_state || sourceState(data.ue5g);

    return (
      <Panel>
        {error && (
          <Message>
            Refresh failed. Showing last available data.
          </Message>
        )}

        <Heading>Live Network Status</Heading>

        <Grid>
          <Field>
            <Label>5G Registration</Label>
            <Status positive={!error && registration === 'registered'}>
              {registration}
            </Status>
          </Field>

          <Field>
            <Label>5G Connection</Label>
            <Status positive={!error && connection === 'connected'}>
              {connection}
            </Status>
          </Field>

          {field('4G Context', sourceState(data.ue4g))}
          {field('Serving gNodeB', gnb.gnb_id)}
          {field('PLMN', tai.plmn)}
          {field('Tracking Area', tai.tac_hex)}
          {field('NR Cell Identity', cgi.nci)}
          {field(
            'Active PDU Sessions',
            sessionsKnown ? activeSessions.length : 'Unknown'
          )}
          {field('Uplink AMBR', rate(ambr.uplink))}
          {field('Downlink AMBR', rate(ambr.downlink))}
        </Grid>

        <Section>
          <Heading>Data Sessions</Heading>

          {!sessionsKnown && (
            <Message>
              Session information is unavailable or incomplete.
            </Message>
          )}

          {sessionsKnown && sessions.length === 0 && (
            <Message>No PDU sessions found.</Message>
          )}

          {sessions.map((session, index) => {
            const slice = session.snssai || {};
            const n3 = session.n3 || {};
            const ran = n3.gnb || {};
            const upf = n3.upf || {};
            const flows = session.qos_flows || [];

            return (
              <Session key={`${session.psi}-${index}`}>
                <Heading>PDU Session {session.psi}</Heading>

                <Grid>
                  {field('State', session.pdu_state)}
                  {field('DNN', session.dnn)}
                  {field('IPv4 Address', session.ipv4)}
                  {field('IPv6 Address', session.ipv6)}
                  {field('SST', slice.sst)}
                  {field(
                    'SD',
                    slice.sd === 'ffffff'
                      ? 'Not specified'
                      : slice.sd
                  )}
                  {field('gNodeB GTP-U', ran.addr)}
                  {field('UPF GTP-U', upf.addr)}
                  {field('Downlink TEID', ran.teid)}
                  {field('Uplink TEID', upf.teid)}
                </Grid>

                <Heading>QoS Flows</Heading>

                {flows.map((flow, i) => (
                  <Grid key={i}>
                    {field('QFI', flow.qfi)}
                    {field('5QI', flow['5qi'])}
                  </Grid>
                ))}
              </Session>
            );
          })}
        </Section>

        <Section>
          <Heading>Network Security</Heading>

          <Grid>
            {field(
              'Security Context',
              security.valid === 1
                ? 'Valid'
                : security.valid === 0
                  ? 'Invalid'
                  : 'Unknown'
            )}
            {field('Integrity Algorithm', security.int)}
            {field('Ciphering Algorithm', security.enc)}
          </Grid>

          {security.enc === 'nea0' && (
            <Message>
              Null NAS ciphering is negotiated.
            </Message>
          )}
        </Section>

        <Timestamp>
          Last updated: {new Date(data.timestamp).toLocaleString()}
        </Timestamp>
      </Panel>
    );
  };

  render() {
    return (
      <LiveData
        key={this.props.imsi}
        endpoint={`subscriber/${encodeURIComponent(this.props.imsi)}`}
        interval={3000}
      >
        {this.renderData}
      </LiveData>
    );
  }
}

export default Live;
