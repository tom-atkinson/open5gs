
import styled from 'styled-components';

export const Page = styled.div`
  padding: 2rem;
  color: #343a40;
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
`;

export const Card = styled.div`
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 1.25rem;
  margin-bottom: 1.5rem;
`;

export const Label = styled.div`
  color: #868e96;
  font-size: 0.85rem;
`;

export const Value = styled.div`
  font-size: 2rem;
  font-weight: 600;
  color: #4263eb;
  margin-top: 0.5rem;
`;

export const Search = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 0.8rem;
  border: 1px solid #dee2e6;
  border-radius: 5px;
  margin-bottom: 1rem;
  font-size: 0.9rem;
`;

export const TableWrapper = styled.div`
  overflow-x: auto;
`;

export const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;

  th, td {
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
  }
`;

export const LinkButton = styled.button`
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
  }
`;

export const Button = styled.button`
  border: 1px solid #dee2e6;
  background: white;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
`;

export const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
`;

export const Filter = styled.button`
  padding: 0.5rem 0.85rem;
  border: 1px solid
    ${p => p.active ? '#4263eb' : '#dee2e6'};
  border-radius: 4px;
  background: ${p => p.active ? '#4263eb' : 'white'};
  color: ${p => p.active ? 'white' : '#495057'};
  cursor: pointer;
`;

export const Status = styled.span`
  display: inline-block;
  padding: 0.25rem 0.6rem;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: capitalize;

  color: ${p =>
    p.tone === 'green' ? '#2b8a3e' :
    p.tone === 'blue' ? '#364fc7' :
    p.tone === 'amber' ? '#e67700' :
    '#495057'};

  background: ${p =>
    p.tone === 'green' ? '#ebfbee' :
    p.tone === 'blue' ? '#edf2ff' :
    p.tone === 'amber' ? '#fff9db' :
    '#f1f3f5'};
`;

export const Warning = styled.div`
  padding: 1rem;
  margin-bottom: 1rem;
  background: #fff9db;
  color: #856404;
  border-radius: 5px;
`;

export const DetailGrid = styled.div`
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  overflow-wrap: break-word;
`;

export function display(value) {
  return value === null ||
    value === undefined ||
    value === ''
      ? '—'
      : value;
}

