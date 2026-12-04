
import styled from "styled-components";

export const theme = {
  text: "#111111",
  muted: "#858585",
  border: "#E2E5EC",
  primary: "#354FB5",
  primarySoft: "#F1F3FC",
  dropBg: "#F3F4FC",
  dropBorder: "#8492C9",
  iconCircle: "#E5EAFD",
  error: "#E53935",
};

export const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.28);
`;

export const Modal = styled.div`
  box-sizing: border-box;
  width: 580px;
  max-width: 100%;
  max-height: calc(100vh - 30px);
  overflow-y: auto;
  padding: 24px 22px;
  color: ${theme.text};
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.14);

  @media (max-width: 480px) {
    padding: 20px 16px;
  }
`;

export const Header = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
`;

export const Title = styled.h2`
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: ${theme.text};
`;

export const Subtitle = styled.p`
  margin: 0;
  font-size: 11.5px;
  font-weight: 400;
  color: ${theme.muted};
`;

export const CloseButton = styled.button`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 36px;
  font-size: 17px;
  color: ${theme.primary};
  background: #ffffff;
  border: 1px solid ${theme.border};
  border-radius: 5px;
  cursor: pointer;

  &:hover {
    background: ${theme.primarySoft};
  }

  &:focus-visible {
    outline: 2px solid ${theme.primary};
    outline-offset: 2px;
  }
`;

export const Section = styled.section`
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 12px;
`;

export const SectionIcon = styled.span`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 1px;
  font-size: 21px;
  color: ${theme.text};
`;

export const SectionBody = styled.div`
  flex: 1;
  min-width: 0;
`;

export const SectionTitle = styled.h3`
  margin: 0 0 7px;
  font-size: 13px;
  font-weight: 500;
  color: ${theme.text};
`;

export const Hint = styled.p`
  margin: 0 0 11px;
  font-size: 11px;
  line-height: 1.5;
  color: ${theme.muted};
`;

export const OutlineButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 36px;
  padding: 0 13px;
  font-family: inherit;
  font-size: 10.5px;
  font-weight: 500;
  text-transform: uppercase;
  color: ${({ $dark }) => ($dark ? theme.text : theme.primary)};
  background: #ffffff;
  border: 1px solid ${({ $dark }) =>
    $dark ? "#777777" : theme.primary};
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;

  svg {
    font-size: 15px;
  }

  &:hover {
    background: ${theme.primarySoft};
  }

  &:focus-visible {
    outline: 2px solid ${theme.primary};
    outline-offset: 2px;
  }
`;

export const PrimaryButton = styled(OutlineButton)`
  min-width: 137px;
  min-height: 36px;
  color: #ffffff;
  background: ${theme.primary};
  border-color: ${theme.primary};

  &:hover {
    color: #ffffff;
    background: #293F9A;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

export const DropZone = styled.div`
  box-sizing: border-box;
  width: 100%;
  min-height: 176px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 18px 14px;
  text-align: center;
  background: ${({ $active }) =>
    $active ? "#E9ECFA" : theme.dropBg};
  border: 1.5px dashed ${theme.dropBorder};
  border-radius: 5px;
  transition: background 0.2s ease;

  @media (max-width: 480px) {
    min-height: 160px;
  }
`;

export const UploadCircle = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-bottom: 1px;
  font-size: 19px;
  color: ${theme.primary};
  background: ${theme.iconCircle};
  border-radius: 50%;
`;

export const DropTitle = styled.p`
  margin: 0;
  font-size: 11.5px;
  font-weight: 600;
  color: ${theme.text};
`;

export const Or = styled.span`
  font-size: 10px;
  color: ${theme.muted};
`;

export const Note = styled.p`
  margin: 0;
  font-size: 9.5px;
  color: ${theme.muted};
`;

export const FileChip = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  padding: 7px 11px;
  font-size: 11px;
  color: ${theme.text};
  background: #ffffff;
  border: 1px solid ${theme.border};
  border-radius: 5px;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const RemoveFile = styled.button`
  display: flex;
  align-items: center;
  padding: 2px;
  font-size: 15px;
  color: ${theme.muted};
  background: none;
  border: none;
  cursor: pointer;

  &:hover {
    color: ${theme.error};
  }
`;

export const ErrorText = styled.p`
  margin: 0;
  font-size: 11px;
  color: ${theme.error};
`;

export const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 9px;
  margin-top: 26px;

  @media (max-width: 420px) {
    flex-wrap: wrap;

    button {
      flex: 1;
    }
  }
`;
