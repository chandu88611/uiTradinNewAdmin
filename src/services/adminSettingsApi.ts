import { baseApi } from "./baseApi";

export type ContactType =
  | "support"
  | "sales"
  | "billing"
  | "legal"
  | "whatsapp"
  | "general"
  | "other";

export type AddressType =
  | "registered"
  | "corporate"
  | "billing"
  | "branch"
  | "warehouse"
  | "other";

export type AdminEmail = {
  id?: string;
  type: ContactType;
  email: string;
  label?: string; // optional display label
  isPrimary?: boolean;
};

export type AdminPhone = {
  id?: string;
  type: ContactType;
  countryCode?: string; // +91
  number: string;
  label?: string;
  isPrimary?: boolean;
  isWhatsapp?: boolean;
};

export type AdminAddress = {
  id?: string;
  type: AddressType;
  label?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  googleMapUrl?: string;
};

export type PolicyDocs = {
  privacyPolicy?: string;       // HTML from editor
  refundPolicy?: string;        // HTML from editor
  agreement?: string;           // HTML from editor
  termsAndConditions?: string;  // HTML from editor
};

export type AdminSettings = {
  id?: string;
  title?: string;
  description?: string;
  logoUrl?: string;

  policies?: PolicyDocs;

  emails?: AdminEmail[];
  phones?: AdminPhone[];
  addresses?: AdminAddress[];

  updatedAt?: string;
};

export const adminSettingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    adminGetSettings: builder.query<{ data: AdminSettings }, void>({
      query: () => ({
        url: "/admin/settings",
        method: "GET",
      }),
      providesTags: ["AdminSettings"],
    }),

    adminUpsertSettings: builder.mutation<
      { message: string; data: AdminSettings },
      Partial<AdminSettings>
    >({
      query: (body) => ({
        url: "/admin/settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSettings"],
    }),

    adminUploadLogo: builder.mutation<{ url: string }, FormData>({
      query: (formData) => ({
        url: "/admin/settings/logo",
        method: "POST",
        body: formData,
      }),
    }),
  }),
});

export const {
  useAdminGetSettingsQuery,
  useAdminUpsertSettingsMutation,
  useAdminUploadLogoMutation,
} = adminSettingsApi;
