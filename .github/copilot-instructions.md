<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# MedFlow EHR System - Copilot Instructions

## Project Overview
This is a modern Electronic Health Records (EHR) system built with Next.js, TypeScript, and Tailwind CSS. The system prioritizes accessibility, user experience, and HIPAA compliance.

## Key Design Principles
- **Accessibility First**: High contrast colors, keyboard navigation, screen reader support
- **HIPAA Compliance**: Security headers, data encryption, audit trails
- **Mobile Responsive**: Works seamlessly across all devices
- **User-Friendly**: Intuitive navigation and clear information hierarchy

## Technology Stack
- **Frontend**: Next.js 15 with TypeScript
- **Styling**: Tailwind CSS with custom accessibility-focused design system
- **Icons**: Lucide React for consistent iconography
- **State Management**: React hooks and context
- **Authentication**: NextAuth.js (to be implemented)
- **Database**: MongoDB with Mongoose (to be implemented)

## Color Scheme Guidelines
- Primary: Blue tones (#0ea5e9) for main actions and navigation
- Secondary: Gray tones for text and backgrounds
- Success: Green (#10b981) for positive states
- Warning: Amber (#f59e0b) for cautionary states
- Error: Red (#ef4444) for error states

## Component Structure
- Use functional components with TypeScript interfaces
- Implement proper ARIA labels and semantic HTML
- Follow the established design system in globals.css
- Ensure all interactive elements have focus states

## Accessibility Requirements
- All buttons must have proper focus indicators
- Images must have descriptive alt text
- Forms must have proper labels and validation
- Color contrast ratios must meet WCAG AA standards
- Keyboard navigation must be fully functional

## Security Considerations
- Never log sensitive patient information
- Implement proper input validation and sanitization
- Use secure HTTP headers (already configured in next.config.js)
- Follow HIPAA compliance guidelines for data handling
