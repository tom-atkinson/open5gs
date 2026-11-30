import axios from "axios";

export async function fetchMonitor(endpoint, cancelToken, params = {}) {
  const session = await axios.get("/api/auth/session", {
    timeout: 6000,
    cancelToken,
  });

  const token = session.data.authToken;

  if (!token) {
    throw new Error("Authentication required");
  }

  const response = await axios.get(`/api/monitor/${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    params,
    timeout: 6000,
    cancelToken,
  });

  return response.data;
}

export async function fetchControlCapabilities() {
  const response = await axios.get("/api/control/capabilities", {
    timeout: 6000,
  });

  return response.data;
}

export async function executeSubscriberAction(imsi, action) {
  if (action !== "force-reregistration") {
    throw new Error("Unsupported administrative action");
  }

  const session = await axios.get("/api/auth/session", {
    timeout: 6000,
  });

  const csrfToken = session.data.csrfToken;

  if (!session.data.user || !csrfToken) {
    throw new Error("Authentication required");
  }

  const response = await axios.post(
    `/api/control/subscriber/${encodeURIComponent(imsi)}/${action}`,
    {
      confirm: imsi,
    },
    {
      headers: {
        "X-CSRF-TOKEN": csrfToken,
      },
      timeout: 30000,
    },
  );

  return response.data;
}
