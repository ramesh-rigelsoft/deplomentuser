const path = require('path');
const fs = require('fs');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack');

const dotenv = require("dotenv");
const env = dotenv.config({ path: "./.env.prod" });

class CopyPublicStaticPlugin {
  apply(compiler) {
    compiler.hooks.afterEmit.tap("CopyPublicStaticPlugin", () => {
      const publicDir = path.resolve(__dirname, "public");
      const outDir = path.resolve(__dirname, "build");
      if (!fs.existsSync(publicDir) || !fs.existsSync(outDir)) return;
      const copyRecursive = (srcDir, destDir, isRoot) => {
        fs.mkdirSync(destDir, { recursive: true });
        for (const entry of fs.readdirSync(srcDir)) {
          if (isRoot && entry === "index.html") continue;
          const src = path.join(srcDir, entry);
          const dest = path.join(destDir, entry);
          const stat = fs.statSync(src);
          if (stat.isDirectory()) {
            copyRecursive(src, dest, false);
          } else if (stat.isFile()) {
            fs.copyFileSync(src, dest);
          }
        }
      };
      copyRecursive(publicDir, outDir, true);
    });
  }
}


module.exports = {
  entry: './src/index.js',
  output: {
    filename: "[name].[contenthash:8].bundle.js", // cache-busting
    chunkFilename: "[name].[contenthash:8].chunk.js",
    path: path.resolve(__dirname, "build"),
    clean: true, // remove old files
    publicPath: "/", // for react-router-dom
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            cacheDirectory: true,
          },
        }
      },
      {
        test: /\.css$/, // CSS files
        use: ['style-loader', 'css-loader']
      },
      {
        test: /\.(png|jpe?g|gif|webp|svg)$/i,
        type: 'asset/resource'
      },
    ],
  },
  resolve: {
    extensions: ['.js', '.jsx'] // allow import without extensions
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: "./public/index.html",
      minify: {
        collapseWhitespace: true,
        removeComments: true,
        removeRedundantAttributes: true,
      },
    }),
     new webpack.DefinePlugin({
      "process.env.REACT_APP_API_URL": JSON.stringify(env.parsed.REACT_APP_API_URL),
      "process.env.REACT_APP_LOGIN_CRYPTO_SECRET": JSON.stringify((env.parsed && env.parsed.REACT_APP_LOGIN_CRYPTO_SECRET) || process.env.REACT_APP_LOGIN_CRYPTO_SECRET || ""),
    }),
    new CopyPublicStaticPlugin(),
  ],

   optimization: {
    minimize: true, // enables minification
    runtimeChunk: "single",
    splitChunks: {
      chunks: "all",
      cacheGroups: {
        reactVendor: {
          test: /[\\/]node_modules[\\/](react|react-dom|react-router-dom|react-redux|redux|@reduxjs)[\\/]/,
          name: "react-vendor",
          chunks: "all",
          priority: 20,
        },
      },
    },
  },
  
  mode: 'production'
};
