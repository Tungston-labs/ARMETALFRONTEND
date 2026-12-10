import styled from "styled-components";

export const ActionWrapper = styled.div`
    width: 112px;
    height: 40px;

    display: flex;
    align-items: center;
    justify-content: center;

    gap: 6px;

    overflow: visible;
`;

export const ActionButton = styled.button`
    width: 34px;
    height: 34px;

    padding: 0;
    margin: 0;

    border: none;
    border-radius: 50%;

    background: #f3f4f6;
    color: #374151;

    display: flex;
    align-items: center;
    justify-content: center;

    cursor: pointer;

    flex-shrink: 0;

    position: relative;
    z-index: 10;

    transition: all 0.2s ease;

    &:hover {
        background: #e5e7eb;
        transform: scale(1.08);
    }

    svg {
        display: block;
    }
`;

export const FloatingAction = styled.button`
    width: 34px;
    height: 34px;

    padding: 0;
    margin: 0;

    border: none;
    border-radius: 50%;

    display: ${({ $open }) =>
        $open ? "flex" : "none"};

    align-items: center;
    justify-content: center;

    cursor: pointer;

    flex-shrink: 0;

    transition:
        transform 0.2s ease,
        opacity 0.2s ease;

    ${({ $position }) =>
        $position === "edit" &&
        `
            background: #e8f1ff;
            color: #2563eb;
        `}

    ${({ $position }) =>
        $position === "delete" &&
        `
            background: #ffe8e8;
            color: #dc2626;
        `}

    &:hover {
        transform: scale(1.12);
    }

    svg {
        display: block;
    }
`;
export const ExpandToggle = styled.button`
  width: 26px;
  height: 26px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 1px solid ${colors.border};
  border-radius: 6px;
  color: ${colors.text};
  cursor: pointer;

  &:hover {
    background: #f5f5f5;
  }

  svg {
    transition: transform 0.2s ease;
    transform: rotate(${({ $open }) => ($open ? "90deg" : "0deg")});
  }
`;

export const ExpandedTr = styled.tr`
  &:hover {
    background: transparent;
  }
`;

export const ExpandedTd = styled.td`
  padding: 0;
  background: #fffaf4;
  border-bottom: 1px solid ${colors.border};
  white-space: normal;
`;