module.exports = {
  testEnvironment: "node",
  transform: {
    "^.+\\.js$": "babel-jest", // <--- Dit à Jest d'utiliser Babel pour TOUS les .js
  }
};
