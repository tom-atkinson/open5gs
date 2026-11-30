import React, { Component } from "react";
import styled from "styled-components";
import oc from "open-color";

import {
  fetchControlCapabilities,
  executeSubscriberAction,
} from "../Monitor/api";

const Panel = styled.div`
  padding: 1.5rem;

  h3 {
    color: ${oc.gray[8]};
    margin-top: 0;
  }

  p {
    font-size: 13px;
    line-height: 1.5;
    color: ${oc.gray[6]};
  }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 0;
  border-bottom: 1px solid ${oc.gray[3]};

  strong {
    font-size: 14px;
    color: ${oc.gray[8]};
  }

  p {
    margin: 6px 16px 0 0;
  }
`;

const Button = styled.button`
  padding: 8px 16px;
  border: 1px solid ${oc.indigo[6]};
  border-radius: 4px;
  background: ${oc.indigo[6]};
  color: white;
  cursor: pointer;
  white-space: nowrap;

  &:hover {
    background: ${oc.indigo[7]};
  }

  &:disabled {
    background: ${oc.gray[1]};
    border-color: ${oc.gray[4]};
    color: ${oc.gray[5]};
    cursor: not-allowed;
  }
`;

const SecondaryButton = styled(Button)`
  background: white;
  color: ${oc.gray[7]};
  border-color: ${oc.gray[4]};

  &:hover {
    background: ${oc.gray[1]};
  }
`;

const Confirmation = styled.div`
  margin: 16px 0;
  padding: 18px;
  border: 1px solid ${oc.yellow[4]};
  background: ${oc.yellow[0]};
  border-radius: 6px;
`;

const ButtonGroup = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;

  button {
    margin-left: 8px;
  }
`;

const Message = styled.div`
  margin: 12px 0;
  padding: 14px;
  border-radius: 4px;
  font-size: 13px;
  line-height: 1.5;

  background: ${(p) => (p.error ? oc.red[0] : oc.green[0])};

  color: ${(p) => (p.error ? oc.red[8] : oc.green[8])};
`;

class Actions extends Component {
  state = {
    loading: true,
    enabled: false,
    confirming: false,
    busy: false,
    cooldown: false,
    result: null,
    error: null,
  };

  componentDidMount() {
    this.active = true;
    this.loadCapabilities();
  }

  componentWillUnmount() {
    this.active = false;
    clearTimeout(this.cooldownTimer);
  }

  loadCapabilities = async () => {
    try {
      const capabilities = await fetchControlCapabilities();

      if (this.active) {
        this.setState({
          loading: false,
          enabled: capabilities.forceReregistration,
        });
      }
    } catch (error) {
      if (this.active) {
        this.setState({
          loading: false,
          enabled: false,
          error: "Administrative controls unavailable",
        });
      }
    }
  };

  execute = async () => {
    if (
      this.inFlight ||
      !this.state.enabled ||
      this.state.cooldown ||
      !this.state.confirming
    ) {
      return;
    }

    this.inFlight = true;

    this.setState({
      busy: true,
      confirming: false,
      result: null,
      error: null,
    });

    try {
      const result = await executeSubscriberAction(
        this.props.imsi,
        "force-reregistration",
      );

      if (this.active) {
        this.setState({ result });
      }
    } catch (error) {
      const response = error.response || {};
      const data = response.data || {};

      if (this.active) {
        this.setState({
          error:
            data.error ||
            "Operation outcome unknown. Check live status before retrying.",
        });
      }
    } finally {
      this.inFlight = false;

      if (this.active) {
        this.setState({
          busy: false,
          cooldown: true,
        });

        this.cooldownTimer = setTimeout(() => {
          if (this.active) {
            this.setState({ cooldown: false });
          }
        }, 30000);
      }
    }
  };

  render() {
    const { imsi } = this.props;

    const { loading, enabled, confirming, busy, cooldown, result, error } =
      this.state;

    return (
      <Panel>
        <h3>Subscriber Management</h3>

        <p>
          Network administrative actions affect live subscriber connectivity and
          are recorded in the audit log.
        </p>

        {loading && <p>Checking administrative permissions...</p>}

        {!loading && !enabled && (
          <p>Network control is unavailable or disabled.</p>
        )}

        {error && <Message error>{error}</Message>}

        {result && (
          <Message>
            <strong>Request accepted by AMF</strong>
            <br />
            Operation ID: {result.operationId}
            <br />
            Check Live Status to verify subscriber recovery.
          </Message>
        )}

        <Row>
          <div>
            <strong>Force Re-registration</strong>
            <p>
              Reset the 5G registration context and release existing data
              sessions. The UE may reconnect automatically.
            </p>
          </div>

          <Button
            type="button"
            disabled={loading || !enabled || busy || confirming || cooldown}
            onClick={() => this.setState({ confirming: true })}
          >
            {busy ? "Executing..." : cooldown ? "Please wait" : "Execute"}
          </Button>
        </Row>

        {confirming && (
          <Confirmation>
            <strong>Confirm Force Re-registration</strong>

            <p>Subscriber: {imsi}</p>

            <p>
              This operation will interrupt data connectivity and may change the
              subscriber's assigned IP address.
            </p>

            <p>Reason: REREGISTRATION_REQUIRED</p>

            <ButtonGroup>
              <SecondaryButton
                type="button"
                onClick={() => this.setState({ confirming: false })}
              >
                Cancel
              </SecondaryButton>

              <Button type="button" onClick={this.execute}>
                Confirm Operation
              </Button>
            </ButtonGroup>
          </Confirmation>
        )}

        <Row>
          <div>
            <strong>Release RAN Connection</strong>
            <p>Release the signalling connection.</p>
          </div>
          <Button disabled>Release</Button>
        </Row>

        <Row>
          <div>
            <strong>Release Data Sessions</strong>
            <p>Terminate established data sessions.</p>
          </div>
          <Button disabled>Release</Button>
        </Row>

        <Row>
          <div>
            <strong>Force Deregistration</strong>
            <p>Deregister the subscriber from the network.</p>
          </div>
          <Button disabled>Disconnect</Button>
        </Row>

        <Row>
          <div>
            <strong>Block Subscriber</strong>
            <p>Restrict subsequent network access.</p>
          </div>
          <Button disabled>Block</Button>
        </Row>
      </Panel>
    );
  }
}

export default Actions;
