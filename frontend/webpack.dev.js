const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack');
const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  entry: './src/index.js',
  devtool: 'eval-cheap-module-source-map',
  cache: {
    type: 'filesystem',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].bundle.js',
    chunkFilename: '[name].chunk.js',
    publicPath: '/',
    clean: true // cleans old build files
  },
  optimization: {
    runtimeChunk: 'single',
    splitChunks: {
      chunks: 'all',
    },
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
      {
        test: /\.(woff|woff2|eot|ttf|svg)$/,
        type: 'asset/resource',
      },
    ],
    exprContextCritical: false,
  },
  ignoreWarnings: [
    {
      module: /react-datepicker/,
    },
  ],
  resolve: {
    extensions: ['.js', '.jsx'] // allow import without extensions
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './public/index.html'
    }),
     new webpack.DefinePlugin({
    'process.env.REACT_APP_API_URL': JSON.stringify(process.env.REACT_APP_API_URL),
    'process.env.REACT_APP_LOGIN_CRYPTO_SECRET': JSON.stringify(process.env.REACT_APP_LOGIN_CRYPTO_SECRET || '')
  })
  ],
  devServer: {
    host: '0.0.0.0',
    allowedHosts: 'all',
    port: 3000,
    open: false,
    hot: true,
    compress: false,
    historyApiFallback: true,
    static: [
      {
        directory: path.resolve(__dirname, 'public'),
        publicPath: '/',
        serveIndex: false,
        watch: true
      }
    ],
    liveReload: false,
    proxy: [
      {
        context: ['/api/items', '/api/sales', '/api/dashboard', '/api/inventory', '/api/expense', '/api/garbage', '/api/repaire'],
        target: 'http://127.0.0.1:8078',
        changeOrigin: true,
        onProxyReq: (proxyReq) => {
          proxyReq.removeHeader('origin');
        },
      },
      {
        context: ['/api'],
        target: 'http://127.0.0.1:8089',
        changeOrigin: true,
        onProxyReq: (proxyReq) => {
          proxyReq.removeHeader('origin');
        },
      },
    ],
  },
  mode: 'development'
};
