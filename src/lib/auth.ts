import NextAuth, { AuthOptions, User as NextAuthUser } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { User, Role, AuditAction, ResourceType } from '@/lib/security/types';
import { PasswordSecurity, RBAC, AuditLogger, AccountSecurity } from '@/lib/security/auth';
import { rolePermissions } from '@/lib/security/types';

// Mock user database (in production, this would be your actual database)
const mockUsers: User[] = [
  {
    id: '1',
    email: 'admin@medflow.com',
    name: 'System Administrator',
    role: Role.SUPER_ADMIN,
    permissions: rolePermissions[Role.SUPER_ADMIN],
    isActive: true,
    mfaEnabled: false,
    passwordHash: '$2b$12$70aPr7DqRNrsB5oiTPs4QePYKAXn6LFbxF8Co.hdEwNKWRabMuFPi', // 'AdminPassword123!'
    failedLoginAttempts: 0,
    lastLogin: new Date()
  },
  {
    id: '2',
    email: 'doctor@medflow.com',
    name: 'Dr. John Smith',
    role: Role.PHYSICIAN,
    permissions: rolePermissions[Role.PHYSICIAN],
    isActive: true,
    mfaEnabled: true,
    passwordHash: '$2b$12$iH.pK32V59r2gIb8qguV9evAk7Ibo8leainTVwwN6C8MJIv7zaZTm', // 'DoctorPassword123!'
    failedLoginAttempts: 0,
    lastLogin: new Date()
  },
  {
    id: '3',
    email: 'nurse@medflow.com',
    name: 'Jane Wilson',
    role: Role.NURSE,
    permissions: rolePermissions[Role.NURSE],
    isActive: true,
    mfaEnabled: false,
    passwordHash: '$2b$12$XWDGXCmdJVfYJyT4cDipN.n5kzXM/3js/8KzieDU165UwkwNauc.K', // 'NursePassword123!'
    failedLoginAttempts: 0,
    lastLogin: new Date()
  }
];

// Extend NextAuth types
declare module 'next-auth' {
  interface User {
    id: string;
    email: string;
    name: string;
    role: Role;
    permissions: string[];
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: Role;
      permissions: string[];
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: Role;
    permissions: string[];
  }
}

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          await AuditLogger.log(
            'unknown',
            Role.PATIENT,
            AuditAction.FAILED_LOGIN,
            ResourceType.SYSTEM,
            'login',
            req?.headers?.['x-forwarded-for'] as string || 'unknown',
            req?.headers?.['user-agent'] as string || 'unknown',
            { reason: 'Missing credentials' },
            false,
            'Missing email or password'
          );
          return null;
        }

        // Find user by email
        const user = mockUsers.find(u => u.email === credentials.email);
        
        if (!user) {
          await AuditLogger.log(
            'unknown',
            Role.PATIENT,
            AuditAction.FAILED_LOGIN,
            ResourceType.SYSTEM,
            'login',
            req?.headers?.['x-forwarded-for'] as string || 'unknown',
            req?.headers?.['user-agent'] as string || 'unknown',
            { email: credentials.email, reason: 'User not found' },
            false,
            'User not found'
          );
          return null;
        }

        // Check if account is locked
        if (AccountSecurity.isAccountLocked(user)) {
          await AuditLogger.log(
            user.id,
            user.role,
            AuditAction.FAILED_LOGIN,
            ResourceType.SYSTEM,
            'login',
            req?.headers?.['x-forwarded-for'] as string || 'unknown',
            req?.headers?.['user-agent'] as string || 'unknown',
            { reason: 'Account locked' },
            false,
            'Account is locked due to too many failed attempts'
          );
          return null;
        }

        // Check if account is active
        if (!user.isActive) {
          await AuditLogger.log(
            user.id,
            user.role,
            AuditAction.FAILED_LOGIN,
            ResourceType.SYSTEM,
            'login',
            req?.headers?.['x-forwarded-for'] as string || 'unknown',
            req?.headers?.['user-agent'] as string || 'unknown',
            { reason: 'Account inactive' },
            false,
            'Account is inactive'
          );
          return null;
        }

        // Verify password
        const isValidPassword = await PasswordSecurity.verifyPassword(
          credentials.password,
          user.passwordHash
        );

        if (!isValidPassword) {
          // Increment failed login attempts
          user.failedLoginAttempts += 1;
          
          // Lock account if too many failed attempts
          if (AccountSecurity.shouldLockAccount(user.failedLoginAttempts)) {
            user.lockedUntil = AccountSecurity.getLockoutEndTime(user.failedLoginAttempts);
          }

          await AuditLogger.log(
            user.id,
            user.role,
            AuditAction.FAILED_LOGIN,
            ResourceType.SYSTEM,
            'login',
            req?.headers?.['x-forwarded-for'] as string || 'unknown',
            req?.headers?.['user-agent'] as string || 'unknown',
            { 
              reason: 'Invalid password',
              failedAttempts: user.failedLoginAttempts,
              accountLocked: user.lockedUntil ? true : false
            },
            false,
            'Invalid password'
          );
          return null;
        }

        // Successful login - reset failed attempts
        const resetData = AccountSecurity.resetFailedAttempts(user);
        user.failedLoginAttempts = resetData.failedLoginAttempts!;
        user.lockedUntil = resetData.lockedUntil;
        user.lastLogin = new Date();

        // Log successful login
        await AuditLogger.log(
          user.id,
          user.role,
          AuditAction.LOGIN,
          ResourceType.SYSTEM,
          'login',
          req?.headers?.['x-forwarded-for'] as string || 'unknown',
          req?.headers?.['user-agent'] as string || 'unknown',
          { loginTime: new Date().toISOString() },
          true
        );

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          permissions: user.permissions
        } as NextAuthUser;
      }
    })
  ],
  
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60, // 1 hour
    updateAge: 15 * 60, // Update session every 15 minutes
  },
  
  jwt: {
    maxAge: 60 * 60, // 1 hour
  },
  
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.permissions = user.permissions;
      }
      return token;
    },
    
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.permissions = token.permissions;
      }
      return session;
    },
  },
  
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  
  events: {
    async signOut({ token }) {
      if (token?.id) {
        await AuditLogger.log(
          token.id as string,
          token.role as Role,
          AuditAction.LOGOUT,
          ResourceType.SYSTEM,
          'logout',
          'unknown',
          'unknown',
          { logoutTime: new Date().toISOString() },
          true
        );
      }
    },
  },
};

export default NextAuth(authOptions);
