// navigationService.js

let navigateFn;

export const setNavigate = (navFunc) => {
  navigateFn = navFunc;
 
};

export const navigateTo = (path, options) => {
  if (navigateFn) {
    navigateFn(path, options);
  } else {
    console.error("Navigation function is not set yet!");
  }
};
