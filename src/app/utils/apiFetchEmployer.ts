const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api/v1`;


export async function apiFetchEmployer(
  endpoint: string,
  options: RequestInit = {}
) {

  let accessToken =
    localStorage.getItem("employer_token");


  let headers: HeadersInit = {
    ...options.headers,
  };


  if (accessToken) {
    headers = {
      ...headers,
      Authorization: `Bearer ${accessToken}`,
    };
  }



  let response = await fetch(
    `${API_URL}${endpoint}`,
    {
      ...options,
      headers,
    }
  );



  // ==============================
  // Access Token Expired
  // ==============================

  if (response.status === 401) {


    const refreshToken =
      localStorage.getItem(
        "employer_refresh_token"
      );



    if (!refreshToken) {

      logout();

      return response;
    }




    const refreshResponse =
      await fetch(
        `${API_URL}/auth/refresh-token`,
        {

          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },


          body: JSON.stringify({

            refreshToken,

          }),

        }
      );




    // Refresh token expired

    if (!refreshResponse.ok) {

      logout();

      return response;

    }




    const refreshData =
      await refreshResponse.json();



    const newAccessToken =
      refreshData.data?.accessToken ||
      refreshData.accessToken;



    const newRefreshToken =
      refreshData.data?.refreshToken ||
      refreshData.refreshToken;



    if (!newAccessToken) {

      logout();

      return response;

    }




    localStorage.setItem(
      "employer_token",
      newAccessToken
    );



    if(newRefreshToken){

      localStorage.setItem(
        "employer_refresh_token",
        newRefreshToken
      );

    }





    // ==============================
    // Retry Original Request
    // ==============================


    let retryHeaders: HeadersInit = {
      ...options.headers,

      Authorization:
        `Bearer ${newAccessToken}`,
    };



    response =
      await fetch(
        `${API_URL}${endpoint}`,
        {

          ...options,

          headers:
            retryHeaders,

        }
      );

  }



  return response;

}





// ==============================
// Logout
// ==============================


function logout() {
  const candidateToken = localStorage.getItem("candidate_token");
  const employerToken = localStorage.getItem("employer_token");

  // Remove all tokens
  localStorage.removeItem("candidate_token");
  localStorage.removeItem("candidate_refresh_token");

  localStorage.removeItem("employer_token");
  localStorage.removeItem("employer_refresh_token");

  localStorage.removeItem("accessToken");


  // Redirect based on previous login type
  if (candidateToken) {
    window.location.href = "/candidate-login";
  } 
  else if (employerToken) {
    window.location.href = "/employer-login";
  } 
  else {
    window.location.href = "/login";
  }
}