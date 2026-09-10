import * as React from "react";
import Box from "@mui/joy/Box";
import Button from "@mui/joy/Button";
import Chip from "@mui/joy/Chip";
import Modal from "@mui/joy/Modal";
import ModalClose from "@mui/joy/ModalClose";
import Sheet from "@mui/joy/Sheet";
import Typography from "@mui/joy/Typography";
import {
  MdArrowForward,
  MdArticle,
  MdBugReport,
  MdFactCheck,
  MdPolicy,
  MdSecurity,
  MdVerified,
} from "react-icons/md";
import { FaGithub } from "react-icons/fa";
import TwoSidedLayout from "../components/TwoSidedLayout";
import { logBlockClick as logButtonClick } from "../utils/logger";

const detailItems = [
  {
    icon: <MdSecurity size={18} />,
    text: <><b>Scope:</b> White-box assessment of a Next.js portfolio, starting with the contact API trust boundary.</>,
  },
  {
    icon: <MdBugReport size={18} />,
    text: <><b>Findings:</b> Insufficient server-side input validation and internal backend error disclosure.</>,
  },
  {
    icon: <MdPolicy size={18} />,
    text: <><b>Remediation:</b> Request validation, body-size limits, controlled client errors, and server-side diagnostics.</>,
  },
  {
    icon: <MdVerified size={18} />,
    text: <><b>Verification:</b> 33 focused contact route tests passing; full existing suite at 35 tests passing.</>,
  },
  {
    icon: <MdFactCheck size={18} />,
    text: <><b>Status:</b> Candidate remediation is prepared; owner review and production verification are still pending.</>,
  },
  {
    icon: <MdArticle size={18} />,
    text: <><b>Artifacts:</b> Attack-surface map, findings, retest report, and publication-ready case-study copy.</>,
  },
];

const BasicModal: React.FC = () => {
  const [open, setOpen] = React.useState<boolean>(false);

  return (
    <React.Fragment>
      <Button
        variant="outlined"
        color="neutral"
        onClick={() => {
          setOpen(true);
          logButtonClick("Learn More (Security Assessment)");
        }}
      >
        Learn More
      </Button>
      <Modal
        aria-labelledby="modal-title"
        aria-describedby="modal-desc"
        open={open}
        onClose={() => setOpen(false)}
        sx={{ display: "flex", justifyContent: "center", alignItems: "center" }}
      >
        <Sheet
          variant="outlined"
          sx={{
            maxWidth: { xs: 360, sm: 640, md: 760 },
            width: "100%",
            maxHeight: "85vh",
            overflow: "hidden",
            borderRadius: "lg",
            boxShadow: "lg",
          }}
        >
          <ModalClose variant="plain" sx={{ m: 1 }} />
          <Box
            sx={{
              px: 3,
              py: 2.25,
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Typography component="h2" id="modal-title" level="h3" fontWeight="xl">
                Security Assessment and Remediation
              </Typography>
              <Chip size="sm" variant="soft" color="primary">
                Case Study
              </Chip>
            </Box>
            <Typography level="body-sm" textColor="text.secondary">
              Finding-to-fix workflow for the portfolio contact API.
            </Typography>
          </Box>

          <Box sx={{ p: 3, overflowY: "auto" }} id="modal-desc">
            <Typography level="h4" sx={{ mb: 1 }}>
              Key Aspects
            </Typography>
            <Box
              component="ul"
              role="list"
              sx={{
                listStyle: "none",
                p: 0,
                m: 0,
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.25,
              }}
            >
              {detailItems.map((item, index) => (
                <Box
                  component="li"
                  key={index}
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 1,
                    p: 1.25,
                    borderRadius: "sm",
                    bgcolor: "background.level1",
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Box sx={{ color: "white", mt: "2px" }}>{item.icon}</Box>
                  <Typography level="body-sm">{item.text}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Sheet>
      </Modal>
    </React.Fragment>
  );
};

export default function SecurityAssessment() {
  return (
    <div id="security-assessment">
      <TwoSidedLayout
        technologies={[
          "Next.js",
          "TypeScript",
          "Application Security",
          "API Testing",
          "Zod",
          "Jest",
          "OWASP",
        ]}
        alt="Security assessment case study cover"
        img="/sc_cover.jpg"
      >
        <Typography
          level="h1"
          fontWeight="xl"
          lineHeight="2.5rem"
          fontSize="clamp(1.875rem, 1.3636rem + 2.1818vw, 3rem)"
        >
          Next.js Application Security Assessment
        </Typography>
        <Typography fontSize="lg" lineHeight="lg">
          A finding-to-fix case study for my own Next.js portfolio contact API: source review,
          attack-surface mapping, controlled testing, input-validation remediation, and documented
          retesting.
        </Typography>
        <BasicModal />
        <Button
          size="lg"
          component="a"
          href="https://github.com/curiousmockingbird/next.js_portfolio/tree/security-assessment/security-assessment"
          target="_blank"
          startDecorator={<MdArrowForward size={35} />}
          onClick={() => logButtonClick("Docs (Security Assessment)")}
        >
          Assessment docs
        </Button>
        <Button
          size="lg"
          component="a"
          href="https://github.com/curiousmockingbird/next.js_portfolio"
          target="_blank"
          startDecorator={<FaGithub size={35} />}
          onClick={() => logButtonClick("Repo (Security Assessment)")}
        >
          Repo
        </Button>
      </TwoSidedLayout>
    </div>
  );
}
