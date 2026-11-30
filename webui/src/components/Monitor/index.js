import React, { Component } from "react";
import styled from "styled-components";
import Overview from "./Overview";

import RanNodes from "./RanNodes";
import LiveUes from "./LiveUes";
import Sessions from "./Sessions";

const Wrapper = styled.div`
  min-height: 100%;
  background: #f1f3f5;
`;

const Navigation = styled.div`
  display: flex;
  flex-wrap: wrap;
  background: white;
  padding: 0 2rem;
  border-bottom: 1px solid #dee2e6;
`;

const Tab = styled.button`
  padding: 1rem 1.25rem;
  border: none;
  border-bottom: 3px solid ${(p) => (p.active ? "#4263eb" : "transparent")};
  background: transparent;
  color: ${(p) => (p.active ? "#4263eb" : "#868e96")};
  font-size: 0.9rem;
  font-weight: ${(p) => (p.active ? 600 : 400)};
  cursor: pointer;

  &:hover {
    color: #4263eb;
    background: #f8f9fa;
  }
`;

const Placeholder = styled.div`
  margin: 2rem;
  padding: 2rem;
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  color: #868e96;
`;

const tabs = [
  ["overview", "Overview"],
  ["ran", "RAN Nodes"],
  ["ues", "Live UEs"],
  ["sessions", "Sessions"],
  ["traffic", "Traffic"],
  ["events", "Events"],
];

class Monitor extends Component {
  state = {
    activeTab: "overview",
  };

  render() {
    const { activeTab } = this.state;

    return (
      <Wrapper>
        <Navigation>
          {tabs.map(([id, label]) => (
            <Tab
              key={id}
              active={activeTab === id}
              onClick={() => this.setState({ activeTab: id })}
            >
              {label}
            </Tab>
          ))}
        </Navigation>

        {activeTab === "overview" ? (
          <Overview session={this.props.session} />
        ) : activeTab === "ran" ? (
          <RanNodes />
        ) : activeTab === "ues" ? (
          <LiveUes />
        ) : activeTab === "sessions" ? (
          <Sessions />
        ) : (
          <Placeholder>
            <h2>{tabs.find((t) => t[0] === activeTab)[1]}</h2>
            This monitoring view is under development.
          </Placeholder>
        )}
      </Wrapper>
    );
  }
}

export default Monitor;
