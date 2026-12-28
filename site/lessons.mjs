// What the website says about each lesson and demo, in order.
export const lessons = {
  "01-hello": { title: "Hello, Blood", learn: "Functions, text, tests, and why main says it needs Stdio" },
  "02-types": { title: "Structs, enums and match", learn: "Describing data, covering every case, life without null" },
  "03-ownership": { title: "Ownership", learn: "Borrow, mut and move, with no lifetimes to write" },
  "04-errors": { title: "Errors", learn: "Failures in the signature, and three ways to deal with them" },
  "05-effects": { title: "Effects", learn: "Asking for files, clocks and networks, and swapping them out in tests" },
  "06-testing": { title: "Testing", learn: "Property tests that invent their own examples" },
  "07-contracts": { title: "Contracts", learn: "Types with rules, such as a percentage that cannot be 250" },
  "08-cleanup": { title: "Cleaning up", learn: "defer, errdefer, and files you cannot forget to close" },
  "09-concurrency": { title: "Doing things at once", learn: "Tasks that always finish, and data races that do not compile" },
  "10-wasm": { title: "Into the browser", learn: "A tiny WebAssembly module, called from plain JavaScript" },
};

export const demos = {
  tally: "Counts the words in text files. A whole program in one file",
  todo: "A to-do list that saves to JSON and looks after your file",
  links: "A small web service, with its router and client written for you",
};
