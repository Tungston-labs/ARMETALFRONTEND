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

/*
  Breakpoints
    > 1400px  : full column count ($cols)
    <= 1400px : at most 4 columns
    <= 900px  : 2 columns
    <= 600px  : 1 column (phones)
*/

export const Page = styled.form`
  box-sizing: border-box;
  width: 100%;
  background: ${theme.bg};
  padding: 20px;
  color: ${theme.text};

  @media (max-width: 900px) {
    padding: 16px;
  }
  @media (max-width: 600px) {
    padding: 12px;
  }
`;

export const SectionTitle = styled.h3`
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 500;
`;

export const Card = styled.section`
  box-sizing: border-box;
  background: ${theme.card};
  padding: 24px 34px 28px;
  margin-bottom: 28px;

  @media (max-width: 900px) {
    padding: 20px 20px 24px;
    margin-bottom: 22px;
  }
  @media (max-width: 600px) {
    padding: 16px;
    margin-bottom: 18px;
  }
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $cols }) => $cols || 5}, minmax(0, 1fr));
  gap: ${({ $gap }) => $gap || "20px 16px"};
  align-items: end; /* inputs line up even when a label wraps to 2 lines */

  @media (max-width: 1400px) {
    grid-template-columns: repeat(
      ${({ $cols }) => Math.min($cols || 5, 4)},
      minmax(0, 1fr)
    );
  }
  @media (max-width: 900px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 600px) {
    grid-template-columns: 1fr;
    gap: 16px;
  }
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  grid-column: ${({ $span }) => ($span ? `span ${$span}` : "auto")};

  @media (max-width: 900px) {
    grid-column: auto; /* a span would break the 1/2-column layouts */
  }
`;

export const Label = styled.label`
  font-size: ${({ $small }) => ($small ? "12.5px" : "13px")};
  line-height: 1.3;
  text-transform: uppercase;
  overflow-wrap: anywhere; /* long labels wrap instead of overflowing */
`;

export const Required = styled.span`
  color: ${theme.required};
  margin-left: 3px;
`;

const controlStyles = `
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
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

  /* bigger touch target; 16px stops iOS from zooming on focus */
  @media (max-width: 600px) {
    height: 44px;
    font-size: 16px;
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

/* One batch (or service price) row, with a divider between rows */
export const BatchRow = styled.div`
  margin-bottom: 14px;

  & + & {
    padding-top: 14px;
    border-top: 1px dashed ${theme.border};
  }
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

  @media (max-width: 600px) {
    height: 36px;
    font-size: 12px;
  }
`;

export const RemoveButton = styled(AddButton)`
  background: ${theme.required};
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 14px;

  @media (max-width: 600px) {
    flex-direction: column-reverse; /* Save on top, full width */
  }
`;

const Button = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  height: 40px;
  padding: 0 16px;
  font-family: inherit;
  font-size: 14px;
  text-transform: uppercase;
  border-radius: 4px;
  cursor: pointer;
  transition: filter 0.15s, background 0.15s;

  &:focus-visible { outline: 2px solid ${theme.primary}; outline-offset: 2px; }
  &:disabled { opacity: 0.7; cursor: not-allowed; }

  @media (max-width: 600px) {
    width: 100%;
    height: 44px;
  }
`;

export const CancelButton = styled(Button)`
  min-width: 86px;
  color: ${theme.text};
  background: transparent;
  border: 1px solid ${theme.text};

  &:hover { background: rgba(0, 0, 0, 0.04); }
`;

export const SaveButton = styled(Button)`
  min-width: 206px;
  color: #fff;
  background: ${theme.primary};
  border: 1px solid ${theme.primary};

  &:hover { filter: brightness(1.08); }
`;