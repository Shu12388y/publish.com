import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiRequest } from "@/config/api";

export type Subscriber = {
  _id: string;
  email: string;
  topicsubscriber: {
    _id: string;
    topicName: string;
  };
  isActive: boolean;
  isVerified: boolean;
  organizationId: string;
};

export type SubscriberPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type SubscriberState = {
  subscribers: Subscriber[];
  pagination: SubscriberPagination;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

const initialState: SubscriberState = {
  subscribers: [],
  pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
  status: "idle",
  error: null,
};

export const fetchSubscribers = createAsyncThunk(
  "subscribers/fetchAll",
  async ({ page, limit }: { page: number; limit: number }) =>
    apiRequest<{
      subscribers: Subscriber[];
      pagination: SubscriberPagination;
    }>(`subscribers?page=${page}&limit=${limit}`, undefined, "GET"),
);

export const createSubscriber = createAsyncThunk(
  "subscribers/create",
  async ({ email, topic }: { email: string; topic: string }) =>
    apiRequest<{ subscriber: Subscriber }>("subscribers", {
      email,
      topics: topic,
    }),
);

export const deleteSubscribers = createAsyncThunk(
  "subscribers/deleteMany",
  async (ids: string[]) => {
    const result = await apiRequest<{
      message: string;
      deletedCount: number;
    }>("subscribers/bulk-delete", { ids });
    return { ...result, ids };
  },
);

export const deleteAllSubscribers = createAsyncThunk(
  "subscribers/deleteAll",
  async () =>
    apiRequest<{ message: string; deletedCount: number }>(
      "subscribers",
      undefined,
      "DELETE",
    ),
);

export const uploadSubscribers = createAsyncThunk(
  "subscribers/upload",
  async ({ file, topic }: { file: File; topic: string }) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("topics", topic);
    return apiRequest<{ message: string; count: number }>(
      "subscribers/csv",
      formData,
    );
  },
);

const subscriberSlice = createSlice({
  name: "subscribers",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubscribers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchSubscribers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.subscribers = action.payload.subscribers;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchSubscribers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Could not load subscribers";
      })
      .addCase(createSubscriber.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(createSubscriber.fulfilled, (state) => {
        state.status = "succeeded";
      })
      .addCase(createSubscriber.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Could not add subscriber";
      })
      .addCase(deleteSubscribers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(deleteSubscribers.fulfilled, (state, action) => {
        state.status = "succeeded";
        const deletedIDs = new Set(action.payload.ids);
        state.subscribers = state.subscribers.filter(
          (subscriber) => !deletedIDs.has(subscriber._id),
        );
        state.pagination.total = Math.max(
          0,
          state.pagination.total - action.payload.deletedCount,
        );
        state.pagination.totalPages = Math.ceil(
          state.pagination.total / state.pagination.limit,
        );
      })
      .addCase(deleteSubscribers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Could not delete subscribers";
      })
      .addCase(deleteAllSubscribers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(deleteAllSubscribers.fulfilled, (state) => {
        state.status = "succeeded";
        state.subscribers = [];
        state.pagination = {
          ...state.pagination,
          page: 1,
          total: 0,
          totalPages: 0,
        };
      })
      .addCase(deleteAllSubscribers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Could not delete all subscribers";
      })
      .addCase(uploadSubscribers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(uploadSubscribers.fulfilled, (state) => {
        state.status = "succeeded";
      })
      .addCase(uploadSubscribers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Could not upload subscribers";
      });
  },
});

export default subscriberSlice.reducer;
