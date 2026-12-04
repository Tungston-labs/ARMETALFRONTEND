import styled from "styled-components";

export const theme = {
  bg: "#F3F7FE",
  card: "#FFFFFF",
  border: "#E3E7EE",
  text: "#111111",
  muted: "#7A7F87",
  disabled: "#EEEEEE",
  required: "#E53935",
  primary: "#3350B5",
  accent: "#F5820D",
};

export const Page = styled.form`
  background: ${theme.bg};
  padding: 8px;
  color: ${theme.text};
  padding: 20px;
`;

export const SectionTitle = styled.h3`
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 500;
`;

export const Card = styled.section`
  background: ${theme.card};
  padding: 24px 34px 28px;
  margin-bottom: 28px;
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $cols }) => $cols || 5}, minmax(0, 1fr));
  gap: ${({ $gap }) => $gap || "20px 16px"};

  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  grid-column: ${({ $span }) => ($span ? `span ${$span}` : "auto")};

  @media (max-width: 1100px) {
    grid-column: auto;
  }
`;

export const Label = styled.label`
  font-size: ${({ $small }) => ($small ? "12.5px" : "13px")};
  text-transform: uppercase;
  white-space: nowrap;
`;

export const Required = styled.span`
  color: ${theme.required};
  margin-left: 3px;
`;

const controlStyles = `
  box-sizing: border-box;
  width: 100%;
  height: 40px;
  padding: 0 12px;
  font-family: inherit;
  font-size: 13px;
  color: ${theme.text};
  background: #fff;
  border: 1px solid ${theme.border};
  border-radius: 4px;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;

  &::placeholder { color: ${theme.muted}; }
  &:focus {
    border-color: ${theme.primary};
    box-shadow: 0 0 0 3px rgba(51, 80, 181, 0.15);
  }
  &:disabled, &[readonly] {
    background: ${theme.disabled};
    color: ${theme.muted};
    cursor: not-allowed;
  }
`;

export const Input = styled.input`${controlStyles}`;

export const SelectWrapper = styled.div`
  position: relative;
  width: 100%;
`;

export const SelectIcon = styled.span`
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  font-size: 14px;
  color: ${theme.text};
  pointer-events: none;
`;

export const Select = styled.select`
  ${controlStyles}
  appearance: none;
  padding-right: 32px;
  cursor: pointer;
`;

export const AddButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  height: 28px;
  padding: 0 12px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  color: #fff;
  background: ${theme.accent};
  border: none;
  border-radius: 4px;
  cursor: pointer;

  &:hover { filter: brightness(0.95); }
  &:focus-visible { outline: 2px solid ${theme.primary}; outline-offset: 2px; }
`;

export const Actions = styled.div`
  display: flex;
  gap: 14px;
`;

const Button = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  height: 40px;
  font-family: inherit;
  font-size: 14px;
  text-transform: uppercase;
  border-radius: 4px;
  cursor: pointer;
  transition: filter 0.15s, background 0.15s;

  &:focus-visible { outline: 2px solid ${theme.primary}; outline-offset: 2px; }
`;

export const CancelButton = styled(Button)`
  width: 86px;
  color: ${theme.text};
  background: transparent;
  border: 1px solid ${theme.text};

  &:hover { background: rgba(0, 0, 0, 0.04); }
`;

export const SaveButton = styled(Button)`
  width: 206px;
  color: #fff;
  background: ${theme.primary};
  border: 1px solid ${theme.primary};

  &:hover { filter: brightness(1.08); }
`;